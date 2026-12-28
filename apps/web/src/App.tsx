import { useCallback, useEffect, useMemo, useState } from "react";
import { formatMbps, type Device, type Incident, type Overview, type SimulatorScenario, type TelemetrySample } from "@nnip/shared";
import { IncidentPanel } from "./components/IncidentPanel.js";
import { MetricChart } from "./components/MetricChart.js";
import { Topology } from "./components/Topology.js";
import { api } from "./lib/api.js";

export function App() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [history, setHistory] = useState<TelemetrySample[]>([]);
  const [selectedLinkId, setSelectedLinkId] = useState("hel-sto");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [clock, setClock] = useState(() => new Date());
  const [deviceQuery, setDeviceQuery] = useState("");
  const [siteFilter, setSiteFilter] = useState("all");

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const load = useCallback(async () => {
    try {
      const [nextOverview, nextDevices, nextIncidents, nextHistory] = await Promise.all([
        api.overview(),
        api.devices(),
        api.incidents(),
        api.history(selectedLinkId, 60),
      ]);
      setOverview(nextOverview);
      setDevices(nextDevices);
      setIncidents(nextIncidents);
      setHistory(nextHistory.samples);
      setError(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load network data");
    } finally {
      setLoading(false);
    }
  }, [selectedLinkId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = window.setInterval(() => void load(), 5000);
    return () => window.clearInterval(timer);
  }, [autoRefresh, load]);

  const selectedLink = useMemo(
    () => overview?.links.find((link) => link.id === selectedLinkId),
    [overview, selectedLinkId],
  );

  async function runAction(id: string, action: () => Promise<unknown>, message: string) {
    setBusyId(id);
    setNotice(null);
    try {
      await action();
      setNotice(message);
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Action failed");
    } finally {
      setBusyId(null);
    }
  }

  async function runScenario(scenario: SimulatorScenario) {
    await runAction(
      `scenario-${scenario}`,
      () => api.scenario(scenario, selectedLinkId),
      scenario === "recovery" || scenario === "normal"
        ? "Simulation returned to normal operation."
        : `Scenario started on ${selectedLink?.name ?? selectedLinkId}. Watch the incident panel.`,
    );
  }

  if (loading && !overview) {
    return <main className="state-screen"><div className="loader" /><p>Loading Nordic network telemetry</p></main>;
  }

  if (!overview) {
    return (
      <main className="state-screen">
        <h1>Nordic Network Intelligence Platform</h1>
        <p className="error-text">{error ?? "API unavailable"}</p>
        <p>Start the API with npm run dev, then retry.</p>
        <button type="button" onClick={() => void load()}>Retry connection</button>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-title">
          <h1>Nordic Network Intelligence Platform</h1>
          <p className="topbar-status">
            <span className={`live-dot ${autoRefresh ? "on" : "paused"}`} aria-hidden="true" />
            {autoRefresh ? "Live monitoring" : "Refresh paused"}
            <span className="topbar-status-sep" aria-hidden="true">·</span>
            Finland, Sweden, Norway
          </p>
        </div>
        <div className="topbar-actions">
          <div className="topbar-meta">
            <span className="clock" aria-label="Local time">{clock.toLocaleTimeString()}</span>
            <span className="muted">Updated {new Date(overview.generatedAt).toLocaleTimeString()}</span>
          </div>
          <div className="button-row">
            <button type="button" className="secondary" onClick={() => setAutoRefresh((value) => !value)}>
              {autoRefresh ? "Pause refresh" : "Resume refresh"}
            </button>
            <button type="button" onClick={() => void load()}>Refresh now</button>
          </div>
        </div>
      </header>

      <div className={`status-strip ${overview.criticalIncidents > 0 ? "critical" : overview.activeIncidents > 0 ? "degraded" : "healthy"}`} role="status">
        <span className="status-strip-dot" aria-hidden="true" />
        <strong>
          {overview.criticalIncidents > 0
            ? `${overview.criticalIncidents} critical incident${overview.criticalIncidents === 1 ? "" : "s"} requiring attention`
            : overview.activeIncidents > 0
              ? `${overview.activeIncidents} active incident${overview.activeIncidents === 1 ? "" : "s"} under watch`
              : "All backbone links operating within thresholds"}
        </strong>
        <span className="status-strip-meta">
          {overview.totalSites} sites, {overview.totalDevices} devices, {overview.totalLinks} monitored links
        </span>
      </div>

      {error && <div className="alert error">{error}</div>}
      {notice && <div className="alert success">{notice}</div>}

      <section className="kpi-grid" aria-label="Network key indicators">
        <article className="kpi-card health-card">
          <HealthRing score={overview.healthScore} />
          <div>
            <span>Network health</span>
            <strong>{overview.healthScore}/100</strong>
            <p>{overview.criticalIncidents > 0 ? "Critical incident active" : "Weighted link and incident score"}</p>
          </div>
        </article>
        <Kpi label="Total throughput" value={formatMbps(overview.totalThroughputMbps)} detail={`${overview.totalLinks} monitored links`} spark={history.map((s) => s.throughputMbps)} color="#34d399" />
        <Kpi label="Average latency" value={`${overview.averageLatencyMs} ms`} detail="Across latest link samples" spark={history.map((s) => s.latencyMs)} color="#a1a1aa" />
        <Kpi label="Average packet loss" value={`${overview.averagePacketLossPercent}%`} detail={`${overview.activeIncidents} active incidents`} spark={history.map((s) => s.packetLossPercent)} color="#f87171" />
      </section>

      <section className="main-grid">
      <div className="panel topology-panel">
        <div className="panel-head">
          <div>
            <p className="eyebrow">Topology</p>
            <h2>Inter-site backbone</h2>
          </div>
          <p className="muted">Select a link to inspect its history. Percentages show current utilization.</p>
        </div>
        <Topology sites={overview.sites} links={overview.links} selectedLinkId={selectedLinkId} onSelect={setSelectedLinkId} />
        <div className="link-picker">
          {overview.links.map((link) => (
            <button
              key={link.id}
              type="button"
              className={link.id === selectedLinkId ? "chip selected" : "chip"}
              onClick={() => setSelectedLinkId(link.id)}
            >
              {link.name}
            </button>
          ))}
        </div>
      </div>

        <div className="panel selected-panel">
          <div className="panel-head">
            <div>
              <p className="eyebrow">Selected link</p>
              <h2>{selectedLink?.name ?? "Link detail"}</h2>
            </div>
            <span className={`badge ${selectedLink?.health ?? "unknown"}`}>{selectedLink?.health ?? "unknown"}</span>
          </div>
          {selectedLink && (
            <p className="link-endpoints">
              {selectedLink.fromDeviceId} to {selectedLink.toDeviceId}, interface {selectedLink.interfaceName},
              capacity {formatMbps(selectedLink.capacityMbps)}
            </p>
          )}
          {selectedLink?.latest && (
            <div className="metric-grid">
              <div className="metric-cell"><span>Throughput</span><strong>{formatMbps(selectedLink.latest.throughputMbps)}</strong></div>
              <div className="metric-cell"><span>Utilization</span><strong>{selectedLink.latest.utilizationPercent}%</strong></div>
              <div className="metric-cell"><span>Latency</span><strong>{selectedLink.latest.latencyMs} ms</strong></div>
              <div className="metric-cell"><span>Jitter</span><strong>{selectedLink.latest.jitterMs} ms</strong></div>
              <div className="metric-cell"><span>Packet loss</span><strong>{selectedLink.latest.packetLossPercent}%</strong></div>
              <div className="metric-cell"><span>Error rate</span><strong>{selectedLink.latest.errorRatePercent}%</strong></div>
            </div>
          )}
          <MetricChart samples={history} metric="throughputMbps" label="Throughput" unit="Mbps" color="#34d399" />
          <MetricChart samples={history} metric="latencyMs" label="Latency" unit="ms" color="#a1a1aa" threshold={80} thresholdLabel="Warning threshold 80 ms" />
          <MetricChart samples={history} metric="packetLossPercent" label="Packet loss" unit="%" color="#f87171" threshold={2} thresholdLabel="Warning threshold 2%" />
          <div className="scenario-box">
            <div>
              <h3>Simulation scenarios</h3>
              <p>Demo controls for the selected link. These actions call the API and create real incidents in the platform state.</p>
            </div>
            <div className="button-row wrap">
              <button type="button" disabled={busyId !== null} onClick={() => void runScenario("congestion")}>Start congestion</button>
              <button type="button" disabled={busyId !== null} onClick={() => void runScenario("packet-loss")}>Start packet loss</button>
              <button type="button" className="secondary" disabled={busyId !== null} onClick={() => void runScenario("recovery")}>Recover link</button>
            </div>
          </div>
        </div>

      </section>

      <section className="panel incident-panel">
          <div className="panel-head">
            <div>
              <p className="eyebrow">Incident response</p>
              <h2>Active incidents</h2>
            </div>
            <span className="count-pill">{overview.activeIncidents}</span>
          </div>
          <IncidentPanel
            incidents={incidents}
            busyId={busyId}
            onAcknowledge={(id) => void runAction(id, () => api.acknowledge(id), "Incident acknowledged.")}
            onResolve={(id) => void runAction(id, () => api.resolve(id), "Incident resolved.")}
          />
      </section>

      <section className="panel">
        <div className="panel-head">
          <div>
            <p className="eyebrow">Inventory</p>
            <h2>Devices and interfaces</h2>
          </div>
          <p className="muted">Updated {new Date(overview.generatedAt).toLocaleTimeString()}</p>
        </div>
        <div className="inventory-tools">
          <label className="search-field">
            <span>Search devices</span>
            <input
              type="search"
              value={deviceQuery}
              onChange={(event) => setDeviceQuery(event.target.value)}
              placeholder="Hostname, vendor, role or IP"
            />
          </label>
          <label className="search-field">
            <span>Site</span>
            <select value={siteFilter} onChange={(event) => setSiteFilter(event.target.value)}>
              <option value="all">All sites</option>
              {overview.sites.map((site) => (
                <option key={site.id} value={site.id}>{site.city}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Device</th>
                <th>Site</th>
                <th>Role</th>
                <th>Platform</th>
                <th>Health</th>
                <th>CPU</th>
                <th>Memory</th>
                <th>Management IP</th>
              </tr>
            </thead>
            <tbody>
              {devices
                .filter((device) => siteFilter === "all" || device.siteId === siteFilter)
                .filter((device) => {
                  const query = deviceQuery.trim().toLowerCase();
                  if (!query) return true;
                  return [device.hostname, device.vendor, device.model, device.role, device.managementIp]
                    .join(" ").toLowerCase().includes(query);
                })
                .map((device) => (
                <tr key={device.id}>
                  <td><strong>{device.hostname}</strong></td>
                  <td>{overview.sites.find((site) => site.id === device.siteId)?.city ?? device.siteId}</td>
                  <td>{device.role}</td>
                  <td>{device.vendor} {device.model}</td>
                  <td><span className={`badge ${device.health}`}>{device.health}</span></td>
                  <td><UsageBar value={device.cpuPercent} /></td>
                  <td><UsageBar value={device.memoryPercent} /></td>
                  <td className="mono">{device.managementIp}</td>
                </tr>
              ))}
              {devices.filter((device) => siteFilter === "all" || device.siteId === siteFilter).length === 0 && (
                <tr><td colSpan={8} className="empty">No devices match this filter.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <footer>
        <span>Default data is simulated for portfolio demonstration.</span>
        <span>gNMI adapter included for future device lab testing.</span>
      </footer>
    </div>
  );
}

function Kpi({ label, value, detail, spark, color }: {
  label: string;
  value: string;
  detail: string;
  spark: number[];
  color: string;
}) {
  const width = 160;
  const height = 34;
  const max = Math.max(...spark, 1);
  const min = Math.min(...spark, 0);
  const range = Math.max(max - min, 0.001);
  const points = spark.map((v, i) => {
    const x = (i / Math.max(1, spark.length - 1)) * width;
    const y = height - 3 - ((v - min) / range) * (height - 6);
    return `${x},${y}`;
  }).join(" ");
  const delta = spark.length > 1 ? spark[spark.length - 1] - spark[0] : 0;
  return (
    <article className="kpi-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <p>{detail}</p>
      {spark.length > 1 && (
        <div className="kpi-spark">
          <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
            <polyline points={points} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
          <span className="kpi-delta">{delta >= 0 ? "+" : ""}{delta.toFixed(1)} in window</span>
        </div>
      )}
    </article>
  );
}

function HealthRing({ score }: { score: number }) {
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const filled = (Math.min(100, Math.max(0, score)) / 100) * circumference;
  const color = score >= 85 ? "#22c55e" : score >= 60 ? "#eab308" : "#ef4444";
  return (
    <svg className="health-ring" viewBox="0 0 64 64" role="img" aria-label={`Health score ${score} of 100`}>
      <circle cx="32" cy="32" r={radius} fill="none" stroke="#27272a" strokeWidth="6" />
      <circle
        cx="32" cy="32" r={radius} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round"
        strokeDasharray={`${filled} ${circumference}`} transform="rotate(-90 32 32)"
      />
      <text x="32" y="37" textAnchor="middle" className="health-ring-text">{score}</text>
    </svg>
  );
}

function UsageBar({ value }: { value: number }) {
  const level = value >= 90 ? "critical" : value >= 75 ? "degraded" : "healthy";
  return (
    <span className="usage">
      <span className="usage-track"><span className={`usage-fill ${level}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} /></span>
      <span className="usage-value">{value}%</span>
    </span>
  );
}
