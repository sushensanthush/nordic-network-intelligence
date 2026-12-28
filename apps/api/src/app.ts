import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import { z, ZodError } from "zod";
import type { AppConfig } from "./config.js";
import { openApiDocument } from "./openapi.js";
import type { PlatformService } from "./services/platform-service.js";
import type { NetworkSimulator } from "./telemetry/simulator.js";

export interface AppDependencies {
  config: AppConfig;
  platform: PlatformService;
  simulator: NetworkSimulator;
}

const incidentActionSchema = z.object({
  actor: z.string().trim().min(1).max(80).optional(),
  note: z.string().trim().min(1).max(500).optional(),
}).strict();

const scenarioSchema = z.object({
  scenario: z.enum(["normal", "congestion", "packet-loss", "recovery"]),
  linkId: z.string().trim().min(1).max(80).optional(),
}).strict();

const historyQuerySchema = z.object({
  linkId: z.string().trim().min(1),
  limit: z.coerce.number().int().min(1).max(720).default(60),
});

const incidentQuerySchema = z.object({
  status: z.enum(["open", "acknowledged", "resolved"]).optional(),
  severity: z.enum(["warning", "critical"]).optional(),
});

export function createApp({ config, platform, simulator }: AppDependencies) {
  const app = express();
  app.disable("x-powered-by");
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json({ limit: "100kb" }));

  const health = (_request: Request, response: Response) => {
    response.json({
      status: "ok",
      service: "nordic-network-intelligence-platform-api",
      version: "0.1.0",
      dataSource: config.telemetrySource,
      simulated: config.telemetrySource === "simulated",
      timestamp: new Date().toISOString(),
    });
  };
  app.get("/health", health);
  app.get("/api/health", health);
  app.get("/api/openapi.json", (_request, response) => response.json(openApiDocument));
  app.get("/api/docs", (_request, response) => {
    response.type("html").send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>NNIP API</title></head><body><h1>Nordic Network Intelligence Platform API</h1><p>OpenAPI document: <a href="/api/openapi.json">/api/openapi.json</a></p><p>Default demo data is simulated.</p></body></html>`);
  });

  app.get("/api/overview", asyncHandler(async (_request, response) => {
    response.json(await platform.overview());
  }));
  app.get("/api/sites", asyncHandler(async (_request, response) => {
    response.json({ sites: await platform.sites() });
  }));
  app.get("/api/devices", asyncHandler(async (request, response) => {
    const siteId = typeof request.query.siteId === "string" ? request.query.siteId : undefined;
    response.json({ devices: await platform.devices(siteId) });
  }));
  app.get("/api/links", asyncHandler(async (_request, response) => {
    response.json({ links: await platform.links() });
  }));
  app.get("/api/topology", asyncHandler(async (_request, response) => {
    response.json(await platform.topology());
  }));
  app.get("/api/metrics/history", asyncHandler(async (request, response) => {
    const query = historyQuerySchema.parse(request.query);
    const links = await platform.links();
    if (!links.some((link) => link.id === query.linkId)) {
      throw new HttpError(404, "LINK_NOT_FOUND", `Unknown link: ${query.linkId}`);
    }
    response.json(await platform.history(query.linkId, query.limit));
  }));
  app.get("/api/incidents", asyncHandler(async (request, response) => {
    const query = incidentQuerySchema.parse(request.query);
    response.json({ incidents: await platform.listIncidents(query.status, query.severity) });
  }));
  app.get("/api/incidents/:id", asyncHandler(async (request, response) => {
    const incident = await platform.getIncident(request.params.id);
    if (!incident) throw new HttpError(404, "INCIDENT_NOT_FOUND", "Incident not found");
    response.json(incident);
  }));
  app.post("/api/incidents/:id/acknowledge", asyncHandler(async (request, response) => {
    const body = incidentActionSchema.parse(request.body ?? {});
    const incident = await platform.incidents.acknowledge(request.params.id, body.actor, body.note);
    if (!incident) throw new HttpError(404, "INCIDENT_NOT_FOUND", "Incident not found");
    response.json(incident);
  }));
  app.post("/api/incidents/:id/resolve", asyncHandler(async (request, response) => {
    const body = incidentActionSchema.parse(request.body ?? {});
    const incident = await platform.incidents.resolve(request.params.id, body.actor, body.note);
    if (!incident) throw new HttpError(404, "INCIDENT_NOT_FOUND", "Incident not found");
    response.json(incident);
  }));
  app.post("/api/simulator/scenario", asyncHandler(async (request, response) => {
    if (!config.simulatorControl || config.telemetrySource !== "simulated") {
      throw new HttpError(403, "SIMULATOR_CONTROL_DISABLED", "Simulator control is disabled");
    }
    const body = scenarioSchema.parse(request.body ?? {});
    const links = await platform.links();
    const linkId = body.linkId ?? "hel-sto";
    if (!links.some((link) => link.id === linkId)) {
      throw new HttpError(404, "LINK_NOT_FOUND", `Unknown link: ${linkId}`);
    }
    simulator.setScenario(body.scenario, linkId);
    for (const sample of simulator.nextSamples()) {
      await platform.ingest(sample);
    }
    response.json({ accepted: true, ...simulator.getScenario() });
  }));

  app.use((_request, _response, next) => next(new HttpError(404, "NOT_FOUND", "Route not found")));
  app.use(errorHandler);
  return app;
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

function asyncHandler(handler: (request: Request, response: Response) => Promise<void>) {
  return (request: Request, response: Response, next: NextFunction) => {
    void handler(request, response).catch(next);
  };
}

function errorHandler(error: unknown, _request: Request, response: Response, _next: NextFunction) {
  if (error instanceof ZodError) {
    response.status(400).json({
      error: { code: "VALIDATION_ERROR", message: "Request validation failed", details: error.issues },
    });
    return;
  }
  if (error instanceof HttpError) {
    response.status(error.status).json({ error: { code: error.code, message: error.message } });
    return;
  }
  console.error(error);
  response.status(500).json({ error: { code: "INTERNAL_ERROR", message: "Internal server error" } });
}
