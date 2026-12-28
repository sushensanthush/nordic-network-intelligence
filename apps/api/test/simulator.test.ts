import { describe, expect, it } from "vitest";
import { NetworkSimulator } from "../src/telemetry/simulator.js";

describe("NetworkSimulator", () => {
  it("is deterministic for the same seed and timestamp", () => {
    const now = new Date("2026-12-28T00:00:00.000Z");
    const first = new NetworkSimulator(42).nextSamples(now);
    const second = new NetworkSimulator(42).nextSamples(now);
    expect(first).toEqual(second);
    expect(first).toHaveLength(6);
    expect(first.every((sample) => sample.source === "simulated")).toBe(true);
  });

  it("creates history for every link", () => {
    const history = new NetworkSimulator(7).history(10, new Date("2026-12-28T00:00:00.000Z"), 1000);
    expect(history).toHaveLength(60);
    expect(new Set(history.map((sample) => sample.linkId)).size).toBe(6);
  });

  it("packet-loss scenario degrades the selected link", () => {
    const simulator = new NetworkSimulator(99);
    simulator.setScenario("packet-loss", "hel-sto");
    const sample = simulator.nextSamples(new Date("2026-12-28T00:00:00.000Z")).find((item) => item.linkId === "hel-sto");
    expect(sample?.packetLossPercent).toBeGreaterThan(5);
  });
});
