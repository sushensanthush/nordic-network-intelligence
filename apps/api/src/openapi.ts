export const openApiDocument = {
  openapi: "3.1.0",
  info: {
    title: "Nordic Network Intelligence Platform API",
    version: "0.1.0",
    description: "Network observability API. The default demo uses clearly labelled simulated telemetry.",
  },
  servers: [{ url: "http://localhost:4000", description: "Local development" }],
  paths: {
    "/api/health": { get: { summary: "Service health", responses: { "200": { description: "Healthy" } } } },
    "/api/overview": { get: { summary: "Network overview and KPIs", responses: { "200": { description: "Overview" } } } },
    "/api/sites": { get: { summary: "List sites", responses: { "200": { description: "Sites" } } } },
    "/api/devices": {
      get: {
        summary: "List devices",
        parameters: [{ name: "siteId", in: "query", schema: { type: "string" } }],
        responses: { "200": { description: "Devices" } },
      },
    },
    "/api/links": { get: { summary: "List links with latest telemetry", responses: { "200": { description: "Links" } } } },
    "/api/topology": { get: { summary: "Sites, devices and links", responses: { "200": { description: "Topology" } } } },
    "/api/metrics/history": {
      get: {
        summary: "Telemetry history for one link",
        parameters: [
          { name: "linkId", in: "query", required: true, schema: { type: "string" } },
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 720, default: 60 } },
        ],
        responses: { "200": { description: "History" }, "400": { description: "Validation error" }, "404": { description: "Unknown link" } },
      },
    },
    "/api/incidents": {
      get: {
        summary: "List incidents",
        parameters: [
          { name: "status", in: "query", schema: { type: "string", enum: ["open", "acknowledged", "resolved"] } },
          { name: "severity", in: "query", schema: { type: "string", enum: ["warning", "critical"] } },
        ],
        responses: { "200": { description: "Incidents" } },
      },
    },
    "/api/incidents/{id}": {
      get: {
        summary: "Incident detail",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Incident" }, "404": { description: "Not found" } },
      },
    },
    "/api/incidents/{id}/acknowledge": {
      post: {
        summary: "Acknowledge incident",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Updated incident" }, "404": { description: "Not found" } },
      },
    },
    "/api/incidents/{id}/resolve": {
      post: {
        summary: "Resolve incident",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Updated incident" }, "404": { description: "Not found" } },
      },
    },
    "/api/simulator/scenario": {
      post: {
        summary: "Set a simulated scenario for demo and testing",
        responses: { "200": { description: "Scenario accepted" }, "403": { description: "Simulator control disabled" } },
      },
    },
  },
} as const;
