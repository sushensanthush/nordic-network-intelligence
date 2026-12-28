import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { InMemoryNetworkRepository } from "./domain/repository.js";
import { PlatformService } from "./services/platform-service.js";
import { GnmiTelemetrySource } from "./telemetry/gnmi-source.js";
import { SimulatedTelemetrySource } from "./telemetry/simulated-source.js";
import { NetworkSimulator } from "./telemetry/simulator.js";

const config = loadConfig();
const repository = new InMemoryNetworkRepository();
const platform = new PlatformService(repository, config.telemetrySource);
const simulator = new NetworkSimulator(config.simulatorSeed);

if (config.telemetrySource === "simulated") {
  for (const sample of simulator.history(60, new Date(), config.simulatorIntervalMs)) {
    await platform.ingest(sample);
  }
}

const app = createApp({ config, platform, simulator });
const server = app.listen(config.port, config.host, () => {
  console.log(`NNIP API listening on http://${config.host}:${config.port}`);
  console.log(`Telemetry source: ${config.telemetrySource}${config.telemetrySource === "simulated" ? " (simulated data)" : ""}`);
});

const source = config.telemetrySource === "gnmi"
  ? new GnmiTelemetrySource(config)
  : new SimulatedTelemetrySource(simulator, config.simulatorIntervalMs);

source.start((sample) => platform.ingest(sample)).catch((error: unknown) => {
  console.error("Telemetry source stopped", error);
});

async function shutdown(): Promise<void> {
  await source.stop();
  server.close(() => process.exit(0));
}

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
