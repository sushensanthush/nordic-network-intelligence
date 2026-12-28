import { clamp, round, type SimulatorScenario, type TelemetrySample } from "@nnip/shared";
import { seedLinks } from "../domain/topology.js";

interface LinkProfile {
  baseUtilization: number;
  baseLatencyMs: number;
  phase: number;
}

const profiles: Record<string, LinkProfile> = {
  "hel-sto": { baseUtilization: 58, baseLatencyMs: 18, phase: 0.4 },
  "sto-osl": { baseUtilization: 52, baseLatencyMs: 14, phase: 1.7 },
  "hel-osl": { baseUtilization: 44, baseLatencyMs: 29, phase: 3.1 },
  "hel-agg": { baseUtilization: 36, baseLatencyMs: 2, phase: 0.9 },
  "sto-agg": { baseUtilization: 33, baseLatencyMs: 2, phase: 2.2 },
  "osl-agg": { baseUtilization: 31, baseLatencyMs: 2, phase: 4.0 },
};

export class NetworkSimulator {
  private tickCount = 0;
  private scenario: SimulatorScenario = "normal";
  private scenarioLinkId = "hel-sto";
  private scenarioTicksRemaining = 0;
  private readonly random: () => number;

  constructor(seed = 20261228) {
    this.random = mulberry32(seed);
  }

  setScenario(scenario: SimulatorScenario, linkId = "hel-sto"): void {
    this.scenario = scenario;
    this.scenarioLinkId = linkId;
    this.scenarioTicksRemaining = scenario === "normal" || scenario === "recovery" ? 0 : 18;
  }

  getScenario(): { scenario: SimulatorScenario; linkId: string; ticksRemaining: number } {
    return { scenario: this.scenario, linkId: this.scenarioLinkId, ticksRemaining: this.scenarioTicksRemaining };
  }

  nextSamples(now = new Date()): TelemetrySample[] {
    this.tickCount += 1;
    const samples = seedLinks.map((link) => this.sampleForLink(link.id, now));
    if (this.scenarioTicksRemaining > 0) {
      this.scenarioTicksRemaining -= 1;
      if (this.scenarioTicksRemaining === 0) this.scenario = "recovery";
    }
    return samples;
  }

  history(points = 60, end = new Date(), intervalMs = 5000): TelemetrySample[] {
    const samples: TelemetrySample[] = [];
    for (let index = points - 1; index >= 0; index -= 1) {
      samples.push(...this.nextSamples(new Date(end.getTime() - index * intervalMs)));
    }
    return samples;
  }

  private sampleForLink(linkId: string, now: Date): TelemetrySample {
    const link = seedLinks.find((candidate) => candidate.id === linkId);
    if (!link) throw new Error(`Unknown simulated link: ${linkId}`);
    const profile = profiles[linkId] ?? { baseUtilization: 40, baseLatencyMs: 20, phase: 0 };
    const wave = Math.sin(this.tickCount / 9 + profile.phase) * 9;
    const noise = (this.random() - 0.5) * 7;
    let utilization = clamp(profile.baseUtilization + wave + noise, 8, 97);
    let latency = Math.max(1, profile.baseLatencyMs + utilization * 0.22 + (this.random() - 0.5) * 5);
    let jitter = Math.max(0.2, latency * 0.08 + this.random() * 2.2);
    let packetLoss = clamp((utilization - 72) * 0.035 + this.random() * 0.18, 0, 12);
    let errorRate = clamp(this.random() * 0.08 + packetLoss * 0.04, 0, 4);

    const naturalDegradation = linkId === "hel-sto" && this.tickCount % 90 >= 72 && this.tickCount % 90 < 84;
    if (naturalDegradation) {
      utilization = clamp(utilization + 24, 0, 98);
      latency += 58;
      jitter += 11;
      packetLoss += 3.1;
      errorRate += 0.7;
    }

    if (linkId === this.scenarioLinkId && this.scenario === "congestion") {
      utilization = clamp(91 + this.random() * 6, 0, 99);
      latency += 72 + this.random() * 35;
      jitter += 14;
      packetLoss += 2.8 + this.random() * 2.5;
      errorRate += 0.9;
    }
    if (linkId === this.scenarioLinkId && this.scenario === "packet-loss") {
      latency += 46 + this.random() * 28;
      jitter += 18;
      packetLoss += 6.5 + this.random() * 4;
      errorRate += 1.8;
    }

    const cpu = clamp(28 + utilization * 0.48 + (this.random() - 0.5) * 8, 5, 97);
    const memory = clamp(42 + utilization * 0.3 + (this.random() - 0.5) * 6, 10, 96);

    return {
      id: `${linkId}-${now.getTime()}-${this.tickCount}`,
      linkId,
      deviceId: link.fromDeviceId,
      interfaceName: link.interfaceName,
      timestamp: now.toISOString(),
      throughputMbps: round((link.capacityMbps * utilization) / 100, 2),
      utilizationPercent: round(utilization, 2),
      latencyMs: round(latency, 2),
      jitterMs: round(jitter, 2),
      packetLossPercent: round(packetLoss, 3),
      errorRatePercent: round(errorRate, 3),
      cpuPercent: round(cpu, 2),
      memoryPercent: round(memory, 2),
      source: "simulated",
    };
  }
}

export function mulberry32(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let result = value;
    result = Math.imul(result ^ (result >>> 15), result | 1);
    result ^= result + Math.imul(result ^ (result >>> 7), result | 61);
    return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
  };
}
