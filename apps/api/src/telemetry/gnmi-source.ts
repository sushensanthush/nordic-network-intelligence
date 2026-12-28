import { createGnmiClient } from "gnmi-ts";
import { clamp, round, type TelemetrySample } from "@nnip/shared";
import type { AppConfig } from "../config.js";
import type { SampleHandler, TelemetrySource } from "./source.js";

interface CounterState {
  inOctets?: number;
  outOctets?: number;
  inErrors?: number;
  outErrors?: number;
  timestampMs: number;
}

export class GnmiTelemetrySource implements TelemetrySource {
  readonly kind = "gnmi" as const;
  private abortController: AbortController | undefined;
  private previous: CounterState | undefined;

  constructor(private readonly config: AppConfig) {}

  async start(handler: SampleHandler): Promise<void> {
    if (!this.config.gnmiAddress) {
      throw new Error("GNMI_ADDRESS is required when TELEMETRY_SOURCE=gnmi");
    }
    this.abortController = new AbortController();
    const client = createGnmiClient({
      address: this.config.gnmiAddress,
      username: this.config.gnmiUsername,
      password: this.config.gnmiPassword,
      insecure: this.config.gnmiInsecure,
    });

    try {
      for await (const event of client.subscribe({
        paths: this.config.gnmiPaths,
        mode: "SAMPLE",
        sampleIntervalMs: this.config.simulatorIntervalMs,
        encoding: "JSON_IETF",
        signal: this.abortController.signal,
        reconnect: { maxAttempts: 10, initialDelayMs: 1000, maxDelayMs: 30000 },
      })) {
        if (event.type !== "update") continue;
        const sample = this.mapUpdate(event.path, event.value, event.timestamp);
        if (sample) await handler(sample);
      }
    } finally {
      client.close();
    }
  }

  async stop(): Promise<void> {
    this.abortController?.abort();
  }

  private mapUpdate(path: string, value: unknown, timestamp: Date): TelemetrySample | undefined {
    const counters = extractCounters(value);
    if (!counters) return undefined;
    const nowMs = timestamp.getTime();
    const previous = this.previous;
    this.previous = { ...counters, timestampMs: nowMs };
    if (!previous) return undefined;

    const seconds = Math.max(1, (nowMs - previous.timestampMs) / 1000);
    const octetDelta = Math.max(0, (counters.inOctets ?? 0) - (previous.inOctets ?? 0))
      + Math.max(0, (counters.outOctets ?? 0) - (previous.outOctets ?? 0));
    const errorDelta = Math.max(0, (counters.inErrors ?? 0) - (previous.inErrors ?? 0))
      + Math.max(0, (counters.outErrors ?? 0) - (previous.outErrors ?? 0));
    const throughputMbps = (octetDelta * 8) / seconds / 1_000_000;
    const interfaceName = interfaceFromPath(path);

    return {
      id: `gnmi-${nowMs}`,
      linkId: "hel-sto",
      deviceId: "hel-core-01",
      interfaceName,
      timestamp: timestamp.toISOString(),
      throughputMbps: round(throughputMbps, 2),
      utilizationPercent: round(clamp((throughputMbps / 10000) * 100, 0, 100), 2),
      latencyMs: 0,
      jitterMs: 0,
      packetLossPercent: 0,
      errorRatePercent: round(clamp(errorDelta / Math.max(1, octetDelta) * 100, 0, 100), 3),
      cpuPercent: 0,
      memoryPercent: 0,
      source: "gnmi",
    };
  }
}

export function extractCounters(value: unknown): Omit<CounterState, "timestampMs"> | undefined {
  const record = findCounterRecord(value);
  if (!record) return undefined;
  const counters = {
    inOctets: numberField(record, ["in-octets", "inOctets", "in_octets"]),
    outOctets: numberField(record, ["out-octets", "outOctets", "out_octets"]),
    inErrors: numberField(record, ["in-errors", "inErrors", "in_errors"]),
    outErrors: numberField(record, ["out-errors", "outErrors", "out_errors"]),
  };
  return Object.values(counters).some((item) => item !== undefined) ? counters : undefined;
}

export function interfaceFromPath(path: string): string {
  const match = path.match(/interface\[name=([^\]]+)\]/);
  return match?.[1] ?? "unknown";
}

function findCounterRecord(value: unknown): Record<string, unknown> | undefined {
  if (!value || typeof value !== "object") return undefined;
  const record = value as Record<string, unknown>;
  if (["in-octets", "out-octets", "inOctets", "outOctets"].some((key) => key in record)) return record;
  for (const nested of Object.values(record)) {
    const found = findCounterRecord(nested);
    if (found) return found;
  }
  return undefined;
}

function numberField(record: Record<string, unknown>, keys: string[]): number | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "bigint") return Number(value);
    if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
  }
  return undefined;
}
