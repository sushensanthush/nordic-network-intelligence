import type { HealthStatus, Severity, TelemetrySample } from "./types.js";

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function round(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function formatMbps(value: number): string {
  if (value >= 1000) return `${round(value / 1000, 2)} Gbps`;
  return `${round(value, 1)} Mbps`;
}

export function healthFromSample(sample: Pick<TelemetrySample, "packetLossPercent" | "latencyMs" | "utilizationPercent" | "errorRatePercent">): HealthStatus {
  if (sample.packetLossPercent >= 5 || sample.latencyMs >= 140 || sample.utilizationPercent >= 95 || sample.errorRatePercent >= 2) {
    return "critical";
  }
  if (sample.packetLossPercent >= 2 || sample.latencyMs >= 80 || sample.utilizationPercent >= 85 || sample.errorRatePercent >= 0.8) {
    return "degraded";
  }
  return "healthy";
}

export function worstHealth(values: HealthStatus[]): HealthStatus {
  if (values.includes("critical")) return "critical";
  if (values.includes("degraded")) return "degraded";
  if (values.length > 0 && values.every((value) => value === "healthy")) return "healthy";
  return "unknown";
}

export function severityRank(severity: Severity): number {
  return severity === "critical" ? 2 : 1;
}

export function healthScoreFromSamples(samples: TelemetrySample[], activeIncidents: number): number {
  if (samples.length === 0) return 100;
  const penalty = samples.reduce((sum, sample) => {
    return sum + sample.packetLossPercent * 2.4 + Math.max(0, sample.latencyMs - 45) * 0.08 + Math.max(0, sample.utilizationPercent - 75) * 0.25;
  }, 0) / samples.length;
  return Math.round(clamp(100 - penalty - activeIncidents * 3, 0, 100));
}
