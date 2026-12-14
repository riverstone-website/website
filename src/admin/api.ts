export type Account = { id: number; username: string; role: "owner" | "admin"; active?: number };
export type Asset = { src: string; name: string };

export class RequestError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "The request could not be completed.";
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch("/api/admin" + path, { cache: "no-store", ...options });
  if (!response.headers.get("Content-Type")?.includes("application/json")) {
    const message = path === "/session" && response.status < 500
      ? "Studio Admin is waiting for its backend to be connected to this deployment."
      : "The admin server is unavailable. Please try again shortly.";
    throw new RequestError(message, response.status);
  }
  const data = await response.json();
  if (!response.ok) throw new RequestError(data.message || "The request could not be completed.", response.status);
  return data as T;
}

export function send<T>(path: string, method: string, data: unknown = {}) {
  return request<T>(path, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
}
