export type HealthStatus = "healthy" | "degraded" | "critical" | "unknown";
export type Severity = "warning" | "critical";
export type IncidentStatus = "open" | "acknowledged" | "resolved";
export type DeviceRole = "core-router" | "edge-router" | "aggregation-switch" | "access-switch";
export type DataSourceKind = "simulated" | "gnmi";

export interface Site {
  id: string;
  name: string;
  city: string;
  country: "Finland" | "Sweden" | "Norway";
  latitude: number;
  longitude: number;
  health: HealthStatus;
  deviceCount: number;
  activeIncidents: number;
}

export interface Device {
  id: string;
  siteId: string;
  hostname: string;
  role: DeviceRole;
  vendor: string;
  model: string;
  managementIp: string;
  health: HealthStatus;
  cpuPercent: number;
  memoryPercent: number;
  uptimeHours: number;
  lastSeenAt: string;
}

export interface NetworkLink {
  id: string;
  name: string;
  fromSiteId: string;
  toSiteId: string;
  fromDeviceId: string;
  toDeviceId: string;
  interfaceName: string;
  capacityMbps: number;
  health: HealthStatus;
  latest?: TelemetrySample;
}

export interface TelemetrySample {
  id: string;
  linkId: string;
  deviceId: string;
  interfaceName: string;
  timestamp: string;
  throughputMbps: number;
  utilizationPercent: number;
  latencyMs: number;
  jitterMs: number;
  packetLossPercent: number;
  errorRatePercent: number;
  cpuPercent: number;
  memoryPercent: number;
  source: DataSourceKind;
}

export interface IncidentEvent {
  id: string;
  incidentId: string;
  type: "created" | "acknowledged" | "resolved" | "auto-resolved" | "updated";
  actor: string;
  message: string;
  timestamp: string;
}

export interface Incident {
  id: string;
  ruleId: string;
  title: string;
  description: string;
  severity: Severity;
  status: IncidentStatus;
  siteId: string;
  linkId: string;
  deviceId: string;
  metric: string;
  observedValue: number;
  threshold: number;
  unit: string;
  createdAt: string;
  updatedAt: string;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  events: IncidentEvent[];
}

export interface Overview {
  generatedAt: string;
  dataSource: DataSourceKind;
  simulated: boolean;
  healthScore: number;
  totalSites: number;
  totalDevices: number;
  totalLinks: number;
  activeIncidents: number;
  criticalIncidents: number;
  averageLatencyMs: number;
  averagePacketLossPercent: number;
  totalThroughputMbps: number;
  sites: Site[];
  links: NetworkLink[];
  recentIncidents: Incident[];
}

export interface Topology {
  sites: Site[];
  devices: Device[];
  links: NetworkLink[];
}

export interface MetricsHistory {
  linkId: string;
  samples: TelemetrySample[];
}

export interface IncidentActionRequest {
  actor?: string;
  note?: string;
}

export type SimulatorScenario = "normal" | "congestion" | "packet-loss" | "recovery";

export interface SimulatorScenarioRequest {
  scenario: SimulatorScenario;
  linkId?: string;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
