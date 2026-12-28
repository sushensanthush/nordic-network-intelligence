import type { Incident } from "@nnip/shared";

function relativeTime(iso: string): string {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m ago`;
}

export function IncidentPanel({ incidents, busyId, onAcknowledge, onResolve }: {
  incidents: Incident[];
  busyId: string | null;
  onAcknowledge: (id: string) => void;
  onResolve: (id: string) => void;
}) {
  const active = incidents.filter((incident) => incident.status !== "resolved");
  const resolved = incidents.filter((incident) => incident.status === "resolved").slice(0, 4);

  return (
    <div className="incident-list">
      {active.length === 0 && (
        <div className="empty-state">
          <span className="empty-state-dot" aria-hidden="true" />
          <div>
            <strong>All clear</strong>
            <p>No active incidents. The simulated network is inside all thresholds.</p>
          </div>
        </div>
      )}
      {active.map((incident) => (
        <article key={incident.id} className={`incident ${incident.severity}`}>
          <div className="incident-top">
            <span className={`badge ${incident.severity}`}>{incident.severity}</span>
            <span className={`badge status-${incident.status}`}>{incident.status}</span>
            <span className="muted incident-age">{relativeTime(incident.createdAt)}</span>
          </div>
          <h3>{incident.title}</h3>
          <p>{incident.description}</p>
          <div className="incident-meta">
            <span>Observed <strong>{incident.observedValue}{incident.unit}</strong></span>
            <span>Threshold <strong>{incident.threshold}{incident.unit}</strong></span>
            <span>Opened {new Date(incident.createdAt).toLocaleTimeString()}</span>
            {incident.acknowledgedBy && <span>Acknowledged by {incident.acknowledgedBy}</span>}
          </div>
          <div className="button-row">
            {incident.status === "open" && (
              <button type="button" disabled={busyId === incident.id} onClick={() => onAcknowledge(incident.id)}>
                {busyId === incident.id ? "Working" : "Acknowledge"}
              </button>
            )}
            <button type="button" className="secondary" disabled={busyId === incident.id} onClick={() => onResolve(incident.id)}>
              Resolve
            </button>
          </div>
        </article>
      ))}
      {resolved.length > 0 && (
        <div className="resolved-block">
          <h3>Recently resolved</h3>
          {resolved.map((incident) => (
            <div key={incident.id} className="resolved-row">
              <span>{incident.title}</span>
              <span className="resolved-meta">
                {incident.resolvedBy ?? "system"}
                {incident.resolvedAt ? `, ${relativeTime(incident.resolvedAt)}` : ""}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
