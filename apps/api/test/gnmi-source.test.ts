import { describe, expect, it } from "vitest";
import { extractCounters, interfaceFromPath } from "../src/telemetry/gnmi-source.js";

describe("gNMI mapping helpers", () => {
  it("extracts OpenConfig style counters from nested JSON", () => {
    expect(extractCounters({
      counters: {
        "in-octets": "1000",
        "out-octets": 2000,
        "in-errors": 3,
        "out-errors": 4,
      },
    })).toEqual({ inOctets: 1000, outOctets: 2000, inErrors: 3, outErrors: 4 });
  });

  it("extracts interface name from a gNMI path", () => {
    expect(interfaceFromPath("/interfaces/interface[name=ethernet-1/1]/state/counters")).toBe("ethernet-1/1");
    expect(interfaceFromPath("/system/state")).toBe("unknown");
  });
});
