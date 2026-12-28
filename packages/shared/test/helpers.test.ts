import { describe, expect, it } from "vitest";
import { formatMbps, healthFromSample, healthScoreFromSamples, worstHealth } from "../src/index.js";

describe("shared helpers", () => {
  it("formats throughput in Mbps and Gbps", () => {
    expect(formatMbps(640)).toBe("640 Mbps");
    expect(formatMbps(2500)).toBe("2.5 Gbps");
  });

  it("classifies healthy, degraded and critical samples", () => {
    expect(healthFromSample({ packetLossPercent: 0.1, latencyMs: 24, utilizationPercent: 55, errorRatePercent: 0.01 })).toBe("healthy");
    expect(healthFromSample({ packetLossPercent: 2.4, latencyMs: 40, utilizationPercent: 60, errorRatePercent: 0.1 })).toBe("degraded");
    expect(healthFromSample({ packetLossPercent: 6, latencyMs: 40, utilizationPercent: 60, errorRatePercent: 0.1 })).toBe("critical");
  });

  it("returns the worst health in a group", () => {
    expect(worstHealth(["healthy", "degraded"])).toBe("degraded");
    expect(worstHealth(["healthy", "critical", "degraded"])).toBe("critical");
    expect(worstHealth([])).toBe("unknown");
  });

  it("keeps health score inside 0 to 100", () => {
    const score = healthScoreFromSamples([
      {
        id: "s1", linkId: "l1", deviceId: "d1", interfaceName: "eth0", timestamp: new Date().toISOString(),
        throughputMbps: 900, utilizationPercent: 99, latencyMs: 300, jitterMs: 40,
        packetLossPercent: 30, errorRatePercent: 5, cpuPercent: 90, memoryPercent: 90, source: "simulated",
      },
    ], 10);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });
});
