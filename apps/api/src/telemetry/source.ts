import type { TelemetrySample } from "@nnip/shared";

export type SampleHandler = (sample: TelemetrySample) => Promise<void> | void;

export interface TelemetrySource {
  readonly kind: "simulated" | "gnmi";
  start(handler: SampleHandler): Promise<void>;
  stop(): Promise<void>;
}
