CREATE TABLE IF NOT EXISTS sites (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  country TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,
  site_id TEXT NOT NULL REFERENCES sites(id),
  hostname TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL,
  vendor TEXT NOT NULL,
  model TEXT NOT NULL,
  management_ip INET NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS network_links (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  from_site_id TEXT NOT NULL REFERENCES sites(id),
  to_site_id TEXT NOT NULL REFERENCES sites(id),
  from_device_id TEXT NOT NULL REFERENCES devices(id),
  to_device_id TEXT NOT NULL REFERENCES devices(id),
  interface_name TEXT NOT NULL,
  capacity_mbps INTEGER NOT NULL CHECK (capacity_mbps > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS telemetry_samples (
  id TEXT PRIMARY KEY,
  link_id TEXT NOT NULL REFERENCES network_links(id),
  device_id TEXT NOT NULL REFERENCES devices(id),
  interface_name TEXT NOT NULL,
  sampled_at TIMESTAMPTZ NOT NULL,
  throughput_mbps DOUBLE PRECISION NOT NULL,
  utilization_percent DOUBLE PRECISION NOT NULL,
  latency_ms DOUBLE PRECISION NOT NULL,
  jitter_ms DOUBLE PRECISION NOT NULL,
  packet_loss_percent DOUBLE PRECISION NOT NULL,
  error_rate_percent DOUBLE PRECISION NOT NULL,
  cpu_percent DOUBLE PRECISION NOT NULL,
  memory_percent DOUBLE PRECISION NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('simulated', 'gnmi'))
);

CREATE INDEX IF NOT EXISTS telemetry_samples_link_time_idx
  ON telemetry_samples (link_id, sampled_at DESC);

CREATE TABLE IF NOT EXISTS incidents (
  id UUID PRIMARY KEY,
  rule_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('warning', 'critical')),
  status TEXT NOT NULL CHECK (status IN ('open', 'acknowledged', 'resolved')),
  site_id TEXT NOT NULL REFERENCES sites(id),
  link_id TEXT NOT NULL REFERENCES network_links(id),
  device_id TEXT NOT NULL REFERENCES devices(id),
  metric TEXT NOT NULL,
  observed_value DOUBLE PRECISION NOT NULL,
  threshold DOUBLE PRECISION NOT NULL,
  unit TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL,
  acknowledged_at TIMESTAMPTZ,
  acknowledged_by TEXT,
  resolved_at TIMESTAMPTZ,
  resolved_by TEXT
);

CREATE INDEX IF NOT EXISTS incidents_status_created_idx
  ON incidents (status, created_at DESC);

CREATE TABLE IF NOT EXISTS incident_events (
  id UUID PRIMARY KEY,
  incident_id UUID NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  actor TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS incident_events_incident_time_idx
  ON incident_events (incident_id, created_at ASC);
