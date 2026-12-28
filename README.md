# Nordic Network Intelligence Platform

A network observability platform for broadband operations across Helsinki, Stockholm and Oslo. It shows link health, streaming telemetry, topology, device inventory and incident response in one operations dashboard.

The default demo uses clearly labelled simulated telemetry. The codebase also includes a gNMI adapter built on the published [gnmi-ts](https://www.npmjs.com/package/gnmi-ts) package, ready for future device lab testing. Real device validation is future work and is not claimed as complete.

## Why this project exists

Network teams often jump between device counters, latency tools, incident notes and spreadsheets. This platform brings the first operational view together:

- Which Nordic sites are healthy?
- Which backbone links are congested or losing packets?
- Which incidents need acknowledgement or resolution?
- What changed over the last telemetry window?
- How can simulated telemetry be replaced by gNMI streaming telemetry later?

## Features

- Simulated Helsinki, Stockholm and Oslo core sites
- Nine routers and aggregation switches
- Six monitored links, including inter-site backbone and local aggregation links
- Throughput, utilization, latency, jitter, packet loss, interface errors, CPU and memory telemetry
- Deterministic simulator seed for repeatable tests and demos
- Congestion and packet loss scenarios from the dashboard
- Threshold incident engine with warning and critical severity
- Incident acknowledgement, resolution, auto-resolution and audit events
- REST API with validation, structured errors and OpenAPI JSON
- Professional dark operations dashboard with SVG topology and charts
- Auto refresh, pause refresh, loading state and error state
- gNMI telemetry source abstraction using gnmi-ts
- PostgreSQL schema and Docker Compose service for the persistence path
- GitHub Actions CI on Node 20 and Node 22
- Unit and API tests for simulator, incidents, gNMI mapping and endpoints

## Screenshots

![Dashboard on desktop](docs/images/dashboard-desktop.png)

<!-- ![Dashboard on mobile](docs/images/dashboard-mobile.png) -->

## Architecture

```mermaid
flowchart LR
  Simulator["Simulated telemetry source"] --> Platform["Platform service"]
  Gnmi["gNMI source using gnmi-ts"] -. future device lab .-> Platform
  Platform --> Repository["Repository interface"]
  Repository --> Memory["In-memory repository default"]
  Repository -. schema ready .-> Postgres["PostgreSQL"]
  Platform --> Incidents["Incident engine"]
  Platform --> Api["Express REST API"]
  Api --> Web["React operations dashboard"]
```

More detail is in [docs/architecture.md](docs/architecture.md). API detail is in [docs/api.md](docs/api.md). The full beginner friendly run and publish guide is in [docs/STEP_BY_STEP_GUIDE.md](docs/STEP_BY_STEP_GUIDE.md).

## Tech stack

- TypeScript
- Node.js and Express
- React and Vite
- npm workspaces
- gnmi-ts
- Zod validation
- Vitest
- Docker and Docker Compose
- PostgreSQL schema
- GitHub Actions

## Quick start

Requirements:

- Node.js 20 or newer
- npm 10 or newer

Windows PowerShell:

```powershell
cd $env:USERPROFILE\Desktop
Expand-Archive .\nordic-network-intelligence-platform.zip -DestinationPath .
cd .\nordic-network-intelligence-platform
npm install
npm run dev
```

Open:

- Web dashboard: http://localhost:5173
- API health: http://localhost:4000/api/health
- OpenAPI JSON: http://localhost:4000/api/openapi.json

The web app uses a Vite proxy in local development, so browser calls to `/api` are forwarded to the API on port 4000.

## Scripts

```powershell
npm run dev
npm run dev:api
npm run dev:web
npm test
npm run typecheck
npm run build
```

## Docker

```powershell
docker compose up --build
```

Open http://localhost:5173. Docker Compose starts PostgreSQL, the API and the web app. The current application state still uses the in-memory repository by default. PostgreSQL is included with the schema so the persistence adapter can be added without changing the API or dashboard contracts.

## Simulated data honesty

All default metrics, devices, incidents and scenarios are simulated. They are designed to demonstrate network operations concepts, API design, telemetry handling and incident workflows. They are not measurements from Elisa, DNA, Telia, Nokia, Ericsson or any production network.

The gNMI adapter can subscribe to configured gNMI paths and map OpenConfig style interface counters into telemetry samples. It still needs testing against a real router or a vendor lab image, plus site and link mapping configuration for each device.

## Project structure

```text
nordic-network-intelligence-platform/
  apps/
    api/
      src/
        domain/        Topology seed data and repository interface
        routes/        Reserved for future route modules
        services/      Platform service and incident engine
        telemetry/     Simulator, simulated source and gNMI source
        app.ts         Express app and REST endpoints
        index.ts       API startup
      test/            API, simulator, incident and gNMI tests
      Dockerfile
    web/
      src/
        components/    Topology, charts and incident panel
        lib/           API client
        App.tsx        Operations dashboard
        styles.css     Professional dark UI
      Dockerfile
      nginx.conf
  packages/
    shared/
      src/             Shared domain types and helpers
      test/            Shared helper tests
  db/
    migrations/        PostgreSQL schema
  docs/
    STEP_BY_STEP_GUIDE.md
    architecture.md
    api.md
  scripts/
    dev.mjs            Cross-platform local dev runner
  docker-compose.yml
  package.json
```

## API summary

- `GET /api/health`
- `GET /api/overview`
- `GET /api/sites`
- `GET /api/devices`
- `GET /api/links`
- `GET /api/topology`
- `GET /api/metrics/history?linkId=hel-sto&limit=60`
- `GET /api/incidents`
- `GET /api/incidents/:id`
- `POST /api/incidents/:id/acknowledge`
- `POST /api/incidents/:id/resolve`
- `POST /api/simulator/scenario`
- `GET /api/openapi.json`

## Roadmap

- Test the gNMI adapter against a vendor lab device
- Add PostgreSQL repository implementation
- Add authentication and role based access
- Add Prometheus metrics and Grafana dashboard
- Add Kafka or Redpanda telemetry ingestion
- Add alert notifications
- Add anomaly detection for link degradation
- Deploy a free demo when a suitable free tier is available

## Licence

MIT. See [LICENSE](LICENSE).
