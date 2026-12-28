import type { Device, NetworkLink, Site } from "@nnip/shared";

export const seedSites: Array<Omit<Site, "health" | "deviceCount" | "activeIncidents">> = [
  { id: "helsinki", name: "Helsinki Core", city: "Helsinki", country: "Finland", latitude: 60.1699, longitude: 24.9384 },
  { id: "stockholm", name: "Stockholm Core", city: "Stockholm", country: "Sweden", latitude: 59.3293, longitude: 18.0686 },
  { id: "oslo", name: "Oslo Core", city: "Oslo", country: "Norway", latitude: 59.9139, longitude: 10.7522 },
];

export const seedDevices: Device[] = [
  device("hel-core-01", "helsinki", "hel-core-01", "core-router", "Nokia", "7750 SR", "10.10.0.1"),
  device("hel-edge-01", "helsinki", "hel-edge-01", "edge-router", "Nokia", "7250 IXR", "10.10.0.2"),
  device("hel-agg-01", "helsinki", "hel-agg-01", "aggregation-switch", "Cisco", "Catalyst 9500", "10.10.0.3"),
  device("sto-core-01", "stockholm", "sto-core-01", "core-router", "Ericsson", "Router 6675", "10.20.0.1"),
  device("sto-edge-01", "stockholm", "sto-edge-01", "edge-router", "Ericsson", "Router 6672", "10.20.0.2"),
  device("sto-agg-01", "stockholm", "sto-agg-01", "aggregation-switch", "Arista", "7050X", "10.20.0.3"),
  device("osl-core-01", "oslo", "osl-core-01", "core-router", "Juniper", "MX204", "10.30.0.1"),
  device("osl-edge-01", "oslo", "osl-edge-01", "edge-router", "Juniper", "MX10003", "10.30.0.2"),
  device("osl-agg-01", "oslo", "osl-agg-01", "aggregation-switch", "Cisco", "Nexus 9300", "10.30.0.3"),
];

export const seedLinks: Array<Omit<NetworkLink, "health" | "latest">> = [
  {
    id: "hel-sto", name: "Helsinki to Stockholm", fromSiteId: "helsinki", toSiteId: "stockholm",
    fromDeviceId: "hel-core-01", toDeviceId: "sto-core-01", interfaceName: "ethernet-1/1", capacityMbps: 10000,
  },
  {
    id: "sto-osl", name: "Stockholm to Oslo", fromSiteId: "stockholm", toSiteId: "oslo",
    fromDeviceId: "sto-core-01", toDeviceId: "osl-core-01", interfaceName: "ethernet-1/2", capacityMbps: 10000,
  },
  {
    id: "hel-osl", name: "Helsinki to Oslo", fromSiteId: "helsinki", toSiteId: "oslo",
    fromDeviceId: "hel-edge-01", toDeviceId: "osl-edge-01", interfaceName: "ethernet-1/3", capacityMbps: 4000,
  },
  {
    id: "hel-agg", name: "Helsinki aggregation", fromSiteId: "helsinki", toSiteId: "helsinki",
    fromDeviceId: "hel-core-01", toDeviceId: "hel-agg-01", interfaceName: "ethernet-1/10", capacityMbps: 40000,
  },
  {
    id: "sto-agg", name: "Stockholm aggregation", fromSiteId: "stockholm", toSiteId: "stockholm",
    fromDeviceId: "sto-edge-01", toDeviceId: "sto-agg-01", interfaceName: "ethernet-1/10", capacityMbps: 40000,
  },
  {
    id: "osl-agg", name: "Oslo aggregation", fromSiteId: "oslo", toSiteId: "oslo",
    fromDeviceId: "osl-core-01", toDeviceId: "osl-agg-01", interfaceName: "ethernet-1/10", capacityMbps: 40000,
  },
];

function device(
  id: string,
  siteId: string,
  hostname: string,
  role: Device["role"],
  vendor: string,
  model: string,
  managementIp: string,
): Device {
  return {
    id,
    siteId,
    hostname,
    role,
    vendor,
    model,
    managementIp,
    health: "unknown",
    cpuPercent: 0,
    memoryPercent: 0,
    uptimeHours: 720,
    lastSeenAt: new Date(0).toISOString(),
  };
}
