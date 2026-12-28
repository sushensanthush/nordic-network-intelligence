import { randomUUID } from "node:crypto";
import type { Incident, NetworkLink, Severity, TelemetrySample } from "@nnip/shared";
import type { NetworkRepository } from "../domain/repository.js";

interface Rule {
  id: string;
  metric: keyof Pick<TelemetrySample, "packetLossPercent" | "latencyMs" | "utilizationPercent" | "errorRatePercent">;
  label: string;
  unit: string;
  warning: number;
  critical: number;
}

export const incidentRules: Rule[] = [
  { id: "packet-loss", metric: "packetLossPercent", label: "Packet loss", unit: "%", warning: 2, critical: 5 },
  { id: "latency", metric: "latencyMs", label: "Latency", unit: "ms", warning: 80, critical: 140 },
  { id: "utilization", metric: "utilizationPercent", label: "Link utilization", unit: "%", warning: 85, critical: 95 },
  { id: "interface-errors", metric: "errorRatePercent", label: "Interface error rate", unit: "%", warning: 0.8, critical: 2 },
];

export class IncidentEngine {
  private readonly suppressed = new Set<string>();

  constructor(private readonly repository: NetworkRepository) {}

  async evaluate(sample: TelemetrySample, link: Omit<NetworkLink, "health" | "latest">): Promise<Incident[]> {
    const changed: Incident[] = [];
    const incidents = await this.repository.listIncidents();

    for (const rule of incidentRules) {
      const value = sample[rule.metric];
      const key = `${rule.id}:${sample.linkId}`;
      const active = incidents.find(
        (incident) => incident.ruleId === rule.id && incident.linkId === sample.linkId && incident.status !== "resolved",
      );

      if (value < rule.warning) {
        this.suppressed.delete(key);
        if (active) {
          const resolved = this.transition(active, "resolved", "system", `${rule.label} recovered to ${value}${rule.unit}.`, "auto-resolved");
          await this.repository.saveIncident(resolved);
          changed.push(resolved);
        }
        continue;
      }

      if (!active && !this.suppressed.has(key)) {
        const severity: Severity = value >= rule.critical ? "critical" : "warning";
        const incident = this.createIncident(rule, sample, link, severity);
        await this.repository.saveIncident(incident);
        changed.push(incident);
      } else if (active && value >= rule.critical && active.severity !== "critical") {
        const updated: Incident = {
          ...active,
          severity: "critical",
          observedValue: value,
          threshold: rule.critical,
          updatedAt: sample.timestamp,
          events: [
            ...active.events,
            event(active.id, "updated", "system", `${rule.label} escalated to critical at ${value}${rule.unit}.`, sample.timestamp),
          ],
        };
        await this.repository.saveIncident(updated);
        changed.push(updated);
      }
    }
    return changed;
  }

  async acknowledge(id: string, actor = "Operations", note?: string): Promise<Incident | undefined> {
    const incident = await this.repository.getIncident(id);
    if (!incident || incident.status === "resolved") return incident;
    const updated = this.transition(incident, "acknowledged", actor, note ?? "Incident acknowledged for investigation.", "acknowledged");
    await this.repository.saveIncident(updated);
    return updated;
  }

  async resolve(id: string, actor = "Operations", note?: string): Promise<Incident | undefined> {
    const incident = await this.repository.getIncident(id);
    if (!incident || incident.status === "resolved") return incident;
    this.suppressed.add(`${incident.ruleId}:${incident.linkId}`);
    const updated = this.transition(incident, "resolved", actor, note ?? "Incident resolved by operator.", "resolved");
    await this.repository.saveIncident(updated);
    return updated;
  }

  private createIncident(
    rule: Rule,
    sample: TelemetrySample,
    link: Omit<NetworkLink, "health" | "latest">,
    severity: Severity,
  ): Incident {
    const id = randomUUID();
    const threshold = severity === "critical" ? rule.critical : rule.warning;
    const value = sample[rule.metric];
    return {
      id,
      ruleId: rule.id,
      title: `${rule.label} ${severity === "critical" ? "critical" : "elevated"} on ${link.name}`,
      description: `${rule.label} reached ${value}${rule.unit} on ${link.interfaceName}. Threshold is ${threshold}${rule.unit}. Data source: ${sample.source}.`,
      severity,
      status: "open",
      siteId: link.fromSiteId,
      linkId: link.id,
      deviceId: sample.deviceId,
      metric: rule.metric,
      observedValue: value,
      threshold,
      unit: rule.unit,
      createdAt: sample.timestamp,
      updatedAt: sample.timestamp,
      events: [event(id, "created", "system", `Incident created from ${sample.source} telemetry.`, sample.timestamp)],
    };
  }

  private transition(
    incident: Incident,
    status: Incident["status"],
    actor: string,
    message: string,
    type: Incident["events"][number]["type"],
  ): Incident {
    const now = new Date().toISOString();
    return {
      ...incident,
      status,
      updatedAt: now,
      acknowledgedAt: status === "acknowledged" ? now : incident.acknowledgedAt,
      acknowledgedBy: status === "acknowledged" ? actor : incident.acknowledgedBy,
      resolvedAt: status === "resolved" ? now : incident.resolvedAt,
      resolvedBy: status === "resolved" ? actor : incident.resolvedBy,
      events: [...incident.events, event(incident.id, type, actor, message, now)],
    };
  }
}

function event(
  incidentId: string,
  type: Incident["events"][number]["type"],
  actor: string,
  message: string,
  timestamp: string,
) {
  return { id: randomUUID(), incidentId, type, actor, message, timestamp };
}
