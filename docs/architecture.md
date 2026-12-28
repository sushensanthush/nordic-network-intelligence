# Architecture

## Goal

The platform demonstrates how broadband network telemetry can move from devices or a simulator into an operations dashboard with incidents and audit history.

## Components

### Shared package

`packages/shared` contains domain types and pure helpers used by both the API and web app. This keeps site, device, link, telemetry and incident contracts consistent across the monorepo.

### API

`apps/api` is an Express and TypeScript service. It owns telemetry ingestion, incident evaluation, overview calculation and REST endpoints.

Important modules:

- `domain/topology.ts`: Helsinki, Stockholm and Oslo seed topology
- `domain/repository.ts`: repository interface and in-memory implementation
- `telemetry/simulator.ts`: deterministic network simulator
- `telemetry/simulated-source.ts`: interval based simulated telemetry source
- `telemetry/gnmi-source.ts`: gnmi-ts subscription adapter
- `services/platform-service.ts`: ingestion, overview, sites, devices, links and topology
- `services/incident-engine.ts`: threshold rules, deduplication, escalation, acknowledgement, resolution and auto-resolution
- `app.ts`: HTTP routes, validation and structured errors
- `openapi.ts`: OpenAPI 3.1 document

### Web

`apps/web` is a React and Vite dashboard. It uses SVG for topology and charts, so the project does not need a heavy chart dependency. Every button calls the API: refresh, pause refresh, scenario controls, acknowledge and resolve.

### Persistence

The default demo uses `InMemoryNetworkRepository`, so it runs with only Node.js and npm. The repository interface is async, which allows a PostgreSQL implementation later without changing service contracts.

PostgreSQL schema is in `db/migrations/001_init.sql`. Docker Compose starts PostgreSQL and applies the schema on first database creation. The current API does not yet write to PostgreSQL. That limitation is intentional and documented until the PostgreSQL repository adapter is implemented and tested.

## Telemetry flow

```mermaid
sequenceDiagram
  participant Source as Telemetry source
  participant Platform as Platform service
  participant Repo as Repository
  participant Engine as Incident engine
  participant API as REST API
  participant Web as Dashboard
  Source->>Platform: Telemetry sample
  Platform->>Repo: Save sample and device metrics
  Platform->>Engine: Evaluate thresholds
  Engine->>Repo: Create, update or resolve incident
  Web->>API: GET overview, history, incidents
  API->>Platform: Read current state
  Platform-->>Web: JSON response
```

## Incident rules

- Packet loss warning at 2 percent, critical at 5 percent
- Latency warning at 80 ms, critical at 140 ms
- Link utilization warning at 85 percent, critical at 95 percent
- Interface error rate warning at 0.8 percent, critical at 2 percent

The engine deduplicates active incidents by rule and link. If an operator resolves an incident while the metric is still breaching, the rule is suppressed for that link until the metric recovers. This prevents immediate duplicate incident spam.

## gNMI path

When `TELEMETRY_SOURCE=gnmi` and `GNMI_ADDRESS` are set, the API creates a gnmi-ts client and subscribes to `GNMI_PATHS`. OpenConfig style interface counters are mapped into throughput and error rate samples.

Current limits:

- Only one default link mapping is included
- Latency, jitter, packet loss, CPU and memory are not derived from interface counters
- Real router or vendor lab testing is still required
- TLS certificate files are not loaded from disk yet

## Security notes

- Simulator control can be disabled with `SIMULATOR_CONTROL=false`
- Request bodies are validated with Zod
- API errors use a consistent JSON shape
- No secrets are committed. Use `.env` locally and keep it out of Git
- Authentication is future work before any public deployment with real data
