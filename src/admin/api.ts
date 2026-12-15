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

export async function uploadImage(file: File) {
  const partSize = 3 * 1024 * 1024;
  if (file.size > partSize * 5) throw new Error("Images can be up to 15 MB.");
  const binary = { "Content-Type": "application/octet-stream" };
  try {
    return await request<Asset>("/media?name=" + encodeURIComponent(file.name), { method: "POST", headers: binary, body: file });
  } catch (error) {
    if (!(error instanceof RequestError) || error.status !== 413 || file.size <= partSize) throw error;
  }

  const path = "/media/" + crypto.randomUUID();
  const parts = Math.ceil(file.size / partSize);
  try {
    for (let index = 0; index < parts; index++) {
      const body = file.slice(partSize * index, partSize * (index + 1));
      await request(path + "?part=" + index, { method: "PUT", headers: binary, body });
    }
    return await send<Asset>(path, "POST", { name: file.name, parts });
  } catch (error) {
    await request(path, { method: "DELETE" }).catch(() => {});
    throw error;
  }
}
