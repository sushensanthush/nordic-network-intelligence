import type { Device, Incident, NetworkLink, Site, TelemetrySample } from "@nnip/shared";
import { seedDevices, seedLinks, seedSites } from "./topology.js";

export interface NetworkRepository {
  listSites(): Promise<Array<Omit<Site, "health" | "deviceCount" | "activeIncidents">>>;
  listDevices(): Promise<Device[]>;
  listLinks(): Promise<Array<Omit<NetworkLink, "health" | "latest">>>;
  saveSample(sample: TelemetrySample): Promise<void>;
  latestSamples(): Promise<TelemetrySample[]>;
  history(linkId: string, limit: number): Promise<TelemetrySample[]>;
  saveIncident(incident: Incident): Promise<void>;
  listIncidents(): Promise<Incident[]>;
  getIncident(id: string): Promise<Incident | undefined>;
  updateDeviceMetrics(deviceId: string, cpuPercent: number, memoryPercent: number, timestamp: string): Promise<void>;
}

const MAX_SAMPLES_PER_LINK = 720;

export class InMemoryNetworkRepository implements NetworkRepository {
  private readonly samples = new Map<string, TelemetrySample[]>();
  private readonly incidents = new Map<string, Incident>();
  private readonly devices = new Map(seedDevices.map((device) => [device.id, { ...device }]));

  async listSites() {
    return seedSites.map((site) => ({ ...site }));
  }

  async listDevices() {
    return [...this.devices.values()].map((device) => ({ ...device }));
  }

  async listLinks() {
    return seedLinks.map((link) => ({ ...link }));
  }

  async saveSample(sample: TelemetrySample) {
    const existing = this.samples.get(sample.linkId) ?? [];
    existing.push({ ...sample });
    if (existing.length > MAX_SAMPLES_PER_LINK) {
      existing.splice(0, existing.length - MAX_SAMPLES_PER_LINK);
    }
    this.samples.set(sample.linkId, existing);
  }

  async latestSamples() {
    return [...this.samples.values()]
      .map((samples) => samples[samples.length - 1])
      .filter((sample): sample is TelemetrySample => Boolean(sample))
      .map((sample) => ({ ...sample }));
  }

  async history(linkId: string, limit: number) {
    return (this.samples.get(linkId) ?? []).slice(-limit).map((sample) => ({ ...sample }));
  }

  async saveIncident(incident: Incident) {
    this.incidents.set(incident.id, structuredClone(incident));
  }

  async listIncidents() {
    return [...this.incidents.values()]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((incident) => structuredClone(incident));
  }

  async getIncident(id: string) {
    const incident = this.incidents.get(id);
    return incident ? structuredClone(incident) : undefined;
  }

  async updateDeviceMetrics(deviceId: string, cpuPercent: number, memoryPercent: number, timestamp: string) {
    const device = this.devices.get(deviceId);
    if (!device) return;
    device.cpuPercent = cpuPercent;
    device.memoryPercent = memoryPercent;
    device.lastSeenAt = timestamp;
    device.health = cpuPercent >= 90 || memoryPercent >= 92 ? "critical" : cpuPercent >= 75 || memoryPercent >= 82 ? "degraded" : "healthy";
  }
}
