import type { Device, Incident, MetricsHistory, Overview, SimulatorScenario } from "@nnip/shared";

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") ?? "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    try {
      const body = await response.json() as { error?: { message?: string } };
      if (body.error?.message) message = body.error.message;
    } catch {
      // Keep the status based message.
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

export const api = {
  overview: () => request<Overview>("/overview"),
  devices: async () => (await request<{ devices: Device[] }>("/devices")).devices,
  history: (linkId: string, limit = 60) => request<MetricsHistory>(`/metrics/history?linkId=${encodeURIComponent(linkId)}&limit=${limit}`),
  incidents: async () => (await request<{ incidents: Incident[] }>("/incidents")).incidents,
  acknowledge: (id: string) => request<Incident>(`/incidents/${id}/acknowledge`, {
    method: "POST",
    body: JSON.stringify({ actor: "Operations", note: "Acknowledged from dashboard" }),
  }),
  resolve: (id: string) => request<Incident>(`/incidents/${id}/resolve`, {
    method: "POST",
    body: JSON.stringify({ actor: "Operations", note: "Resolved from dashboard" }),
  }),
  scenario: (scenario: SimulatorScenario, linkId: string) => request<{ accepted: boolean }>("/simulator/scenario", {
    method: "POST",
    body: JSON.stringify({ scenario, linkId }),
  }),
};
