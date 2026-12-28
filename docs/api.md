# API

Base URL in local development:

```text
http://localhost:4000
```

OpenAPI JSON:

```text
GET /api/openapi.json
```

## Endpoints

### Health

```http
GET /api/health
```

Returns service status, version, telemetry source and whether data is simulated.

### Overview

```http
GET /api/overview
```

Returns health score, KPI totals, sites, links and recent incidents.

### Sites, devices, links and topology

```http
GET /api/sites
GET /api/devices
GET /api/devices?siteId=helsinki
GET /api/links
GET /api/topology
```

### Metric history

```http
GET /api/metrics/history?linkId=hel-sto&limit=60
```

`limit` must be between 1 and 720. Unknown links return 404. Missing or invalid input returns 400.

### Incidents

```http
GET /api/incidents
GET /api/incidents?status=open
GET /api/incidents?severity=critical
GET /api/incidents/:id
POST /api/incidents/:id/acknowledge
POST /api/incidents/:id/resolve
```

Acknowledge and resolve body:

```json
{
  "actor": "Operations",
  "note": "Investigating fibre path"
}
```

Both fields are optional. Unknown fields are rejected.

### Simulator scenario

```http
POST /api/simulator/scenario
```

Body:

```json
{
  "scenario": "packet-loss",
  "linkId": "hel-sto"
}
```

Allowed scenarios: `normal`, `congestion`, `packet-loss`, `recovery`.

This endpoint is for the simulated demo. Disable it with `SIMULATOR_CONTROL=false` outside local demo use.

## Error shape

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": []
  }
}
```
