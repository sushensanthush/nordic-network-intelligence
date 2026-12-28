export interface AppConfig {
  port: number;
  host: string;
  corsOrigin: string;
  telemetrySource: "simulated" | "gnmi";
  simulatorSeed: number;
  simulatorIntervalMs: number;
  simulatorControl: boolean;
  gnmiAddress?: string;
  gnmiUsername?: string;
  gnmiPassword?: string;
  gnmiInsecure: boolean;
  gnmiPaths: string[];
}

function numberFromEnv(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return {
    port: numberFromEnv(env.PORT, 4000),
    host: env.HOST ?? "0.0.0.0",
    corsOrigin: env.CORS_ORIGIN ?? "http://localhost:5173",
    telemetrySource: env.TELEMETRY_SOURCE === "gnmi" ? "gnmi" : "simulated",
    simulatorSeed: numberFromEnv(env.SIMULATOR_SEED, 20261228),
    simulatorIntervalMs: numberFromEnv(env.SIMULATOR_INTERVAL_MS, 5000),
    simulatorControl: env.SIMULATOR_CONTROL !== "false",
    gnmiAddress: env.GNMI_ADDRESS,
    gnmiUsername: env.GNMI_USERNAME,
    gnmiPassword: env.GNMI_PASSWORD,
    gnmiInsecure: env.GNMI_INSECURE === "true",
    gnmiPaths: (env.GNMI_PATHS ?? "/interfaces/interface[name=eth0]/state/counters")
      .split(",")
      .map((path) => path.trim())
      .filter(Boolean),
  };
}
