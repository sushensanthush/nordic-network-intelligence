import { useState } from "react";
import type { TelemetrySample } from "@nnip/shared";

export function MetricChart({ samples, metric, label, unit, color, threshold, thresholdLabel }: {
  samples: TelemetrySample[];
  metric: "throughputMbps" | "latencyMs" | "packetLossPercent";
  label: string;
  unit: string;
  color: string;
  threshold?: number;
  thresholdLabel?: string;
}) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const width = 720;
  const height = 190;
  const padLeft = 52;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 26;
  const values = samples.map((sample) => sample[metric]);
  const rawMax = Math.max(...values, threshold ?? 0, 1);
  const max = rawMax * 1.15;
  const decimals = metric === "packetLossPercent" ? 2 : 1;
  const xFor = (index: number) => padLeft + (index / Math.max(1, values.length - 1)) * (width - padLeft - padRight);
  const yFor = (value: number) => height - padBottom - (value / max) * (height - padTop - padBottom);
  const points = values.map((value, index) => `${xFor(index)},${yFor(value)}`).join(" ");
  const area = values.length > 1
    ? `${padLeft},${height - padBottom} ${points} ${xFor(values.length - 1)},${height - padBottom}`
    : "";
  const latest = values.at(-1) ?? 0;
  const hovered = hoverIndex !== null ? samples[hoverIndex] : undefined;

  function onMove(event: React.MouseEvent<SVGSVGElement>) {
    if (samples.length === 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    const x = ratio * width;
    const index = Math.round(((x - padLeft) / (width - padLeft - padRight)) * (samples.length - 1));
    setHoverIndex(Math.min(samples.length - 1, Math.max(0, index)));
  }

  return (
    <div className="chart-card">
      <div className="chart-head">
        <span>{label}</span>
        <strong>
          {hovered
            ? `${hovered[metric].toFixed(decimals)} ${unit} at ${new Date(hovered.timestamp).toLocaleTimeString()}`
            : `${latest.toFixed(decimals)} ${unit}`}
        </strong>
      </div>
      {samples.length === 0 ? (
        <p className="empty">No samples yet.</p>
      ) : (
        <svg
          className="metric-chart"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${label} chart, latest ${latest.toFixed(decimals)} ${unit}`}
          onMouseMove={onMove}
          onMouseLeave={() => setHoverIndex(null)}
        >
          {[0, 0.5, 1].map((ratio) => {
            const value = max * ratio;
            const y = yFor(value);
            return (
              <g key={ratio}>
                <line x1={padLeft} x2={width - padRight} y1={y} y2={y} />
                <text className="chart-axis" x={padLeft - 8} y={y + 3} textAnchor="end">
                  {value.toFixed(metric === "packetLossPercent" ? 1 : 0)}
                </text>
              </g>
            );
          })}
          {threshold !== undefined && threshold <= max && (
            <g>
              <line className="chart-threshold" x1={padLeft} x2={width - padRight} y1={yFor(threshold)} y2={yFor(threshold)} />
              <text className="chart-threshold-label" x={width - padRight} y={yFor(threshold) - 5} textAnchor="end">
                {thresholdLabel ?? `Threshold ${threshold} ${unit}`}
              </text>
            </g>
          )}
          {area && <polygon points={area} fill={color} opacity="0.1" />}
          <polyline points={points} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          {hovered && hoverIndex !== null && (
            <g>
              <line className="chart-cursor" x1={xFor(hoverIndex)} x2={xFor(hoverIndex)} y1={padTop} y2={height - padBottom} />
              <circle cx={xFor(hoverIndex)} cy={yFor(hovered[metric])} r="4" fill={color} stroke="#0a0a0b" strokeWidth="1.5" />
            </g>
          )}
          <text className="chart-axis" x={padLeft} y={height - 8}>
            {new Date(samples[0].timestamp).toLocaleTimeString()}
          </text>
          <text className="chart-axis" x={width - padRight} y={height - 8} textAnchor="end">
            {new Date(samples[samples.length - 1].timestamp).toLocaleTimeString()}
          </text>
        </svg>
      )}
    </div>
  );
}
