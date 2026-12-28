import {
  clamp,
  healthFromSample,
  healthScoreFromSamples,
  round,
  worstHealth,
  type Device,
  type Incident,
  type NetworkLink,
  type Overview,
  type Site,
  type TelemetrySample,
  type Topology,
} from "@nnip/shared";
import type { NetworkRepository } from "../domain/repository.js";
import { IncidentEngine } from "./incident-engine.js";

export class PlatformService {
  readonly incidents: IncidentEngine;

  constructor(
    private readonly repository: NetworkRepository,
    private readonly dataSource: "simulated" | "gnmi",
  ) {
    this.incidents = new IncidentEngine(repository);
  }

  async ingest(sample: TelemetrySample): Promise<void> {
    await this.repository.saveSample(sample);
    await this.repository.updateDeviceMetrics(sample.deviceId, sample.cpuPercent, sample.memoryPercent, sample.timestamp);
    const links = await this.repository.listLinks();
    const link = links.find((candidate) => candidate.id === sample.linkId);
    if (link && link.toDeviceId !== sample.deviceId) {
      // The peer device terminates the same link, so keep its health current too.
      await this.repository.updateDeviceMetrics(
        link.toDeviceId,
        round(clamp(sample.cpuPercent - 4, 5, 97), 2),
        round(clamp(sample.memoryPercent - 3, 10, 96), 2),
        sample.timestamp,
      );
    }
    if (link) await this.incidents.evaluate(sample, link);
  }

  async overview(): Promise<Overview> {
    const [sites, devices, links, incidents] = await Promise.all([
      this.sites(),
      this.devices(),
      this.links(),
      this.repository.listIncidents(),
    ]);
    const latest = links.map((link) => link.latest).filter((sample): sample is TelemetrySample => Boolean(sample));
    const active = incidents.filter((incident) => incident.status !== "resolved");
    return {
      generatedAt: new Date().toISOString(),
      dataSource: this.dataSource,
      simulated: this.dataSource === "simulated",
      healthScore: healthScoreFromSamples(latest, active.length),
      totalSites: sites.length,
      totalDevices: devices.length,
      totalLinks: links.length,
      activeIncidents: active.length,
      criticalIncidents: active.filter((incident) => incident.severity === "critical").length,
      averageLatencyMs: average(latest.map((sample) => sample.latencyMs)),
      averagePacketLossPercent: average(latest.map((sample) => sample.packetLossPercent)),
      totalThroughputMbps: round(latest.reduce((sum, sample) => sum + sample.throughputMbps, 0), 2),
      sites,
      links,
      recentIncidents: incidents.slice(0, 8),
    };
  }

  async sites(): Promise<Site[]> {
    const [baseSites, devices, links, incidents] = await Promise.all([
      this.repository.listSites(),
      this.repository.listDevices(),
      this.links(),
      this.repository.listIncidents(),
    ]);
    return baseSites.map((site) => {
      const siteLinks = links.filter((link) => link.fromSiteId === site.id || link.toSiteId === site.id);
      const activeIncidents = incidents.filter((incident) => incident.siteId === site.id && incident.status !== "resolved").length;
      return {
        ...site,
        health: worstHealth(siteLinks.map((link) => link.health)),
        deviceCount: devices.filter((device) => device.siteId === site.id).length,
        activeIncidents,
      };
    });
  }

  async devices(siteId?: string): Promise<Device[]> {
    const devices = await this.repository.listDevices();
    return siteId ? devices.filter((device) => device.siteId === siteId) : devices;
  }

  async links(): Promise<NetworkLink[]> {
    const [baseLinks, latest] = await Promise.all([
      this.repository.listLinks(),
      this.repository.latestSamples(),
    ]);
    const byLink = new Map(latest.map((sample) => [sample.linkId, sample]));
    return baseLinks.map((link) => {
      const sample = byLink.get(link.id);
      return {
        ...link,
        health: sample ? healthFromSample(sample) : "unknown",
        latest: sample,
      };
    });
  }

  async topology(): Promise<Topology> {
    const [sites, devices, links] = await Promise.all([this.sites(), this.devices(), this.links()]);
    return { sites, devices, links };
  }

  async history(linkId: string, limit: number) {
    return { linkId, samples: await this.repository.history(linkId, limit) };
  }

  async listIncidents(status?: Incident["status"], severity?: Incident["severity"]): Promise<Incident[]> {
    const incidents = await this.repository.listIncidents();
    return incidents.filter((incident) =>
      (status === undefined || incident.status === status)
      && (severity === undefined || incident.severity === severity));
  }

  async getIncident(id: string): Promise<Incident | undefined> {
    return this.repository.getIncident(id);
  }
}

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return round(values.reduce((sum, value) => sum + value, 0) / values.length, 2);
}
