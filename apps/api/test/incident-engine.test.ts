import { describe, expect, it } from "vitest";
import type { TelemetrySample } from "@nnip/shared";
import { InMemoryNetworkRepository } from "../src/domain/repository.js";
import { seedLinks } from "../src/domain/topology.js";
import { IncidentEngine } from "../src/services/incident-engine.js";

function sample(packetLossPercent: number): TelemetrySample {
  return {
    id: `sample-${packetLossPercent}`,
    linkId: "hel-sto",
    deviceId: "hel-core-01",
    interfaceName: "ethernet-1/1",
    timestamp: new Date().toISOString(),
    throughputMbps: 7000,
    utilizationPercent: 70,
    latencyMs: 30,
    jitterMs: 3,
    packetLossPercent,
    errorRatePercent: 0.1,
    cpuPercent: 50,
    memoryPercent: 55,
    source: "simulated",
  };
}

describe("IncidentEngine", () => {
  it("creates one incident and deduplicates repeated breaches", async () => {
    const repository = new InMemoryNetworkRepository();
    const engine = new IncidentEngine(repository);
    const link = seedLinks[0];
    await engine.evaluate(sample(6), link);
    await engine.evaluate(sample(7), link);
    const incidents = await repository.listIncidents();
    expect(incidents).toHaveLength(1);
    expect(incidents[0].severity).toBe("critical");
  });

  it("acknowledges and resolves with audit events", async () => {
    const repository = new InMemoryNetworkRepository();
    const engine = new IncidentEngine(repository);
    await engine.evaluate(sample(3), seedLinks[0]);
    const incident = (await repository.listIncidents())[0];
    const acknowledged = await engine.acknowledge(incident.id, "Sushen", "Checking fibre path");
    expect(acknowledged?.status).toBe("acknowledged");
    const resolved = await engine.resolve(incident.id, "Sushen", "Traffic rerouted");
    expect(resolved?.status).toBe("resolved");
    expect(resolved?.events.map((event) => event.type)).toEqual(["created", "acknowledged", "resolved"]);
  });

  it("auto-resolves when the metric recovers", async () => {
    const repository = new InMemoryNetworkRepository();
    const engine = new IncidentEngine(repository);
    await engine.evaluate(sample(3), seedLinks[0]);
    await engine.evaluate(sample(0.1), seedLinks[0]);
    const incident = (await repository.listIncidents())[0];
    expect(incident.status).toBe("resolved");
    expect(incident.events.at(-1)?.type).toBe("auto-resolved");
  });
});
