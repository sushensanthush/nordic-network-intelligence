import type { SampleHandler, TelemetrySource } from "./source.js";
import { NetworkSimulator } from "./simulator.js";

export class SimulatedTelemetrySource implements TelemetrySource {
  readonly kind = "simulated" as const;
  private timer: NodeJS.Timeout | undefined;

  constructor(
    private readonly simulator: NetworkSimulator,
    private readonly intervalMs: number,
  ) {}

  async start(handler: SampleHandler): Promise<void> {
    const tick = async () => {
      for (const sample of this.simulator.nextSamples()) {
        await handler(sample);
      }
    };
    await tick();
    this.timer = setInterval(() => {
      void tick();
    }, this.intervalMs);
    this.timer.unref?.();
  }

  async stop(): Promise<void> {
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
  }
}
