import { useState } from "react";
import { formatMbps, type NetworkLink, type Site } from "@nnip/shared";

/*
 * Enterprise topology schematic.
 * Fixed balanced triangle layout, generous whitespace, one label scale.
 * No geographic map, no zoom controls: three sites read clearly at any size.
 */
const WIDTH = 920;
const HEIGHT = 560;

const sitePositions: Record<string, { x: number; y: number }> = {
  oslo: { x: 240, y: 150 },
  helsinki: { x: 680, y: 150 },
  stockholm: { x: 460, y: 400 },
};

/* Aggregation nodes sit outside the triangle so links never cross labels. */
const aggPositions: Record<string, { x: number; y: number }> = {
  oslo: { x: 105, y: 340 },
  helsinki: { x: 815, y: 340 },
  stockholm: { x: 680, y: 495 },
};

const healthColors: Record<string, string> = {
  healthy: "#22c55e",
  degraded: "#eab308",
  critical: "#ef4444",
  unknown: "#71717a",
};

function curve(x1: number, y1: number, x2: number, y2: number, bend: number) {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  const cx = mx + (-dy / len) * bend;
  const cy = my + (dx / len) * bend;
  return {
    d: `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`,
    midX: (x1 + 2 * cx + x2) / 4,
    midY: (y1 + 2 * cy + y2) / 4,
  };
}

export function Topology({ sites, links, selectedLinkId, onSelect }: {
  sites: Site[];
  links: NetworkLink[];
  selectedLinkId: string;
  onSelect: (linkId: string) => void;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const hovered = links.find((link) => link.id === hoveredId);

  function geometry(link: NetworkLink) {
    const from = sitePositions[link.fromSiteId] ?? { x: WIDTH / 2, y: HEIGHT / 2 };
    if (link.fromSiteId === link.toSiteId) {
      const agg = aggPositions[link.fromSiteId] ?? { x: from.x, y: from.y + 120 };
      return { ...curve(from.x, from.y, agg.x, agg.y, 0), agg };
    }
    const to = sitePositions[link.toSiteId] ?? { x: WIDTH / 2, y: HEIGHT / 2 };
    /* Bend backbone links slightly outward so badges clear the triangle centre. */
    const bend = link.id === "hel-sto" ? 26 : link.id === "sto-osl" ? -26 : -30;
    return { ...curve(from.x, from.y, to.x, to.y, bend), agg: null };
  }

  return (
    <div className="topology-wrap">
      <div className="topology-stage">
        <svg
          className="topology"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="img"
          aria-label="Topology schematic of Oslo, Stockholm and Helsinki network sites and links"
        >
          <defs>
            <pattern id="topology-dots" width="28" height="28" patternUnits="userSpaceOnUse">
              <circle cx="1.3" cy="1.3" r="1.3" fill="rgba(255,255,255,0.055)" />
            </pattern>
          </defs>
          <rect x="0" y="0" width={WIDTH} height={HEIGHT} fill="url(#topology-dots)" />

          {links.map((link) => {
            const geo = geometry(link);
            const color = healthColors[link.health] ?? healthColors.unknown;
            const selected = link.id === selectedLinkId;
            const aggregation = link.fromSiteId === link.toSiteId;
            const width = aggregation ? 2 : link.capacityMbps >= 10000 ? 4 : 3;
            return (
              <g
                key={link.id}
                className={`topology-link ${link.health} ${selected ? "selected" : ""} ${aggregation ? "aggregation" : "backbone"}`}
                role="button"
                tabIndex={0}
                aria-label={`${link.name}, ${link.health}${link.latest ? `, utilization ${Math.round(link.latest.utilizationPercent)} percent, latency ${link.latest.latencyMs} milliseconds` : ""}`}
                onClick={() => onSelect(link.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onSelect(link.id);
                  }
                }}
                onMouseEnter={() => setHoveredId(link.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(link.id)}
                onBlur={() => setHoveredId(null)}
              >
                <path d={geo.d} className="link-hit" />
                {selected && <path d={geo.d} stroke={color} strokeWidth={width + 10} className="link-glow" />}
                <path d={geo.d} stroke={color} strokeWidth={selected ? width + 1 : width} className="link-line" />
                {!aggregation && (
                  <path d={geo.d} stroke="#fafafa" strokeWidth="1.6" className="link-flow" />
                )}
                {geo.agg && (
                  <g className="agg-node" transform={`translate(${geo.agg.x} ${geo.agg.y})`}>
                    <rect x="-26" y="-15" width="52" height="30" rx="7" />
                    <text y="4">AGG</text>
                  </g>
                )}
                {!aggregation && (
                  <g className="link-badge" transform={`translate(${geo.midX} ${geo.midY})`}>
                    <rect x="-50" y="-23" width="100" height="46" rx="9" />
                    <text className="link-badge-main" y="-3">
                      {link.latest ? `${Math.round(link.latest.utilizationPercent)}%` : "n/a"}
                    </text>
                    <text className="link-badge-sub" y="15">
                      {link.latest ? `${link.latest.latencyMs.toFixed(0)} ms latency` : ""}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {sites.map((site) => {
            const point = sitePositions[site.id] ?? { x: WIDTH / 2, y: HEIGHT / 2 };
            const color = healthColors[site.health] ?? healthColors.unknown;
            const firstLink = links.find(
              (link) => link.fromSiteId === site.id && link.fromSiteId !== link.toSiteId,
            );
            return (
              <g
                key={site.id}
                className={`topology-node ${site.health}`}
                transform={`translate(${point.x} ${point.y})`}
                role="button"
                tabIndex={0}
                aria-label={`${site.city}, ${site.country}, ${site.health}, ${site.deviceCount} devices`}
                onClick={() => firstLink && onSelect(firstLink.id)}
                onKeyDown={(event) => {
                  if ((event.key === "Enter" || event.key === " ") && firstLink) {
                    event.preventDefault();
                    onSelect(firstLink.id);
                  }
                }}
              >
                <circle r="38" className="node-ring" stroke={color} />
                <circle r="27" className="node-core" />
                <path className="node-tower" d="M0 12 L0 -13 M-8 -5 L8 -5 M-6 -11 L6 -11 M-9 12 L9 12" />
                <circle cy="-17" r="3.6" fill={color} className="node-beacon" />
                <text className="node-city" y="64">{site.city}</text>
                <text className="node-country" y="84">{site.country.toUpperCase()}</text>
                <text className="node-meta" y="103">{site.deviceCount} devices</text>
              </g>
            );
          })}
        </svg>

        {hovered?.latest && (
          <div className="topology-tooltip" role="status">
            <strong>{hovered.name}</strong>
            <span>{hovered.health} · capacity {formatMbps(hovered.capacityMbps)}</span>
            <span>Throughput {formatMbps(hovered.latest.throughputMbps)} · utilization {hovered.latest.utilizationPercent}%</span>
            <span>Latency {hovered.latest.latencyMs} ms · jitter {hovered.latest.jitterMs} ms · loss {hovered.latest.packetLossPercent}%</span>
          </div>
        )}
      </div>

      <div className="legend" aria-label="Topology legend">
        <span><i className="dot healthy" />Healthy</span>
        <span><i className="dot degraded" />Degraded</span>
        <span><i className="dot critical" />Critical</span>
        <span><i className="legend-line backbone" />Backbone link</span>
        <span><i className="legend-line aggregation" />Aggregation link</span>
      </div>
    </div>
  );
}
