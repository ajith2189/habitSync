import type { ODataResponse } from "@/types/odata";

const API_BASE = "/odata/v4/catalog";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function getAuthHeaders(username: string): Record<string, string> {
  return {
    Authorization: `Basic ${btoa(username + ":")}`,
    "Content-Type": "application/json",
  };
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.text();
    let message = `HTTP ${response.status}`;
    try {
      const parsed = JSON.parse(body);
      message = parsed.error?.message ?? message;
    } catch {
      if (body) message = body;
    }
    throw new ApiError(response.status, message);
  }
  return response.json() as Promise<T>;
}

export function createApi(username: string) {
  const headers = () => getAuthHeaders(username);

  return {
    get: <T>(path: string) =>
      fetch(`${API_BASE}${path}`, { headers: headers() }).then((r) =>
        handleResponse<T>(r),
      ),

    post: <T>(path: string, body?: unknown) =>
      fetch(`${API_BASE}${path}`, {
        method: "POST",
        headers: headers(),
        body: body ? JSON.stringify(body) : undefined,
      }).then((r) => handleResponse<T>(r)),

    patch: <T>(path: string, body: unknown) =>
      fetch(`${API_BASE}${path}`, {
        method: "PATCH",
        headers: headers(),
        body: JSON.stringify(body),
      }).then((r) => handleResponse<T>(r)),

    delete: (path: string) =>
      fetch(`${API_BASE}${path}`, {
        method: "DELETE",
        headers: headers(),
      }).then((r) => {
        if (!r.ok) return handleResponse<never>(r);
      }),
  };
}

export type Api = ReturnType<typeof createApi>;

export function getCollection<T>(response: ODataResponse<T>): T[] {
  return response.value;
}
