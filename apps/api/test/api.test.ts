import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";
import { InMemoryNetworkRepository } from "../src/domain/repository.js";
import { PlatformService } from "../src/services/platform-service.js";
import { NetworkSimulator } from "../src/telemetry/simulator.js";

let baseUrl = "";
let closeServer: (() => Promise<void>) | undefined;

beforeAll(async () => {
  const config = { ...loadConfig({}), simulatorControl: true };
  const repository = new InMemoryNetworkRepository();
  const platform = new PlatformService(repository, "simulated");
  const simulator = new NetworkSimulator(1234);
  for (const sample of simulator.history(12, new Date(), 1000)) {
    await platform.ingest(sample);
  }
  const app = createApp({ config, platform, simulator });
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
  closeServer = () => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

afterAll(async () => {
  await closeServer?.();
});

describe("API", () => {
  it("reports health and simulated source", async () => {
    const response = await fetch(`${baseUrl}/api/health`);
    expect(response.status).toBe(200);
    const body = await response.json() as { status: string; simulated: boolean };
    expect(body.status).toBe("ok");
    expect(body.simulated).toBe(true);
  });

  it("returns overview with three Nordic sites", async () => {
    const response = await fetch(`${baseUrl}/api/overview`);
    const body = await response.json() as { totalSites: number; sites: Array<{ city: string }>; simulated: boolean };
    expect(body.totalSites).toBe(3);
    expect(body.sites.map((site) => site.city)).toEqual(expect.arrayContaining(["Helsinki", "Stockholm", "Oslo"]));
    expect(body.simulated).toBe(true);
  });

  it("returns topology and metric history", async () => {
    const topology = await (await fetch(`${baseUrl}/api/topology`)).json() as { devices: unknown[]; links: unknown[] };
    expect(topology.devices).toHaveLength(9);
    expect(topology.links).toHaveLength(6);
    const history = await (await fetch(`${baseUrl}/api/metrics/history?linkId=hel-sto&limit=5`)).json() as { samples: unknown[] };
    expect(history.samples).toHaveLength(5);
  });

  it("validates history input and unknown links", async () => {
    expect((await fetch(`${baseUrl}/api/metrics/history`)).status).toBe(400);
    expect((await fetch(`${baseUrl}/api/metrics/history?linkId=missing`)).status).toBe(404);
  });

  it("creates an incident through a scenario and supports acknowledge and resolve", async () => {
    const scenario = await fetch(`${baseUrl}/api/simulator/scenario`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ scenario: "packet-loss", linkId: "hel-sto" }),
    });
    expect(scenario.status).toBe(200);
    const incidents = await (await fetch(`${baseUrl}/api/incidents?status=open`)).json() as { incidents: Array<{ id: string; severity: string }> };
    expect(incidents.incidents.length).toBeGreaterThan(0);
    const id = incidents.incidents[0].id;
    const acknowledged = await fetch(`${baseUrl}/api/incidents/${id}/acknowledge`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ actor: "Test Operator" }),
    });
    expect((await acknowledged.json() as { status: string }).status).toBe("acknowledged");
    const resolved = await fetch(`${baseUrl}/api/incidents/${id}/resolve`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ actor: "Test Operator" }),
    });
    expect((await resolved.json() as { status: string }).status).toBe("resolved");
  });

  it("serves OpenAPI JSON", async () => {
    const body = await (await fetch(`${baseUrl}/api/openapi.json`)).json() as { openapi: string; paths: Record<string, unknown> };
    expect(body.openapi).toBe("3.1.0");
    expect(body.paths["/api/overview"]).toBeDefined();
  });
});
