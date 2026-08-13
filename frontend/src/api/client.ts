import type {
  ApiMessage,
  ContainerInfo,
  ImageInfo,
  RunOptions,
  SearchResult,
  TopImage,
} from "../types";

// Vite exposes env vars prefixed with VITE_ at build/dev time. Falls back to
// localhost:8080, matching the default port the Go backend listens on.
const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error ?? `Request failed with status ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  // System
  systemStatus: () => request<{ status: string }>("/api/system/status"),
  systemStart: () => request<{ output: string }>("/api/system/start", { method: "POST" }),
  systemStop: () => request<{ output: string }>("/api/system/stop", { method: "POST" }),

  // Containers
  listContainers: (all = true) =>
    request<ContainerInfo[]>(`/api/containers?all=${all}`),
  startContainer: (id: string) =>
    request<ApiMessage>(`/api/containers/${encodeURIComponent(id)}/start`, { method: "POST" }),
  stopContainer: (id: string) =>
    request<ApiMessage>(`/api/containers/${encodeURIComponent(id)}/stop`, { method: "POST" }),
  removeContainer: (id: string, force = false) =>
    request<ApiMessage>(`/api/containers/${encodeURIComponent(id)}?force=${force}`, {
      method: "DELETE",
    }),
  containerLogs: (id: string, tail = 200) =>
    request<{ logs: string }>(`/api/containers/${encodeURIComponent(id)}/logs?tail=${tail}`),
  runContainer: (opts: RunOptions) =>
    request<{ output: string }>("/api/containers/run", {
      method: "POST",
      body: JSON.stringify(opts),
    }),

  // Images
  listImages: () => request<ImageInfo[]>("/api/images"),
  pullImage: (reference: string) =>
    request<{ output: string }>("/api/images/pull", {
      method: "POST",
      body: JSON.stringify({ reference }),
    }),
  removeImage: (reference: string) =>
    request<ApiMessage>(`/api/images/${encodeURIComponent(reference)}`, { method: "DELETE" }),

  // Discovery
  search: (query: string, limit = 25) =>
    request<SearchResult[]>(`/api/search?q=${encodeURIComponent(query)}&limit=${limit}`),
  topImages: (limit = 10) => request<TopImage[]>(`/api/top?limit=${limit}`),
};
