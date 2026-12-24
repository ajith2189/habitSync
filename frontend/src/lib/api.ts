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

function getAuthHeaders(
  username: string,
  token?: string,
): Record<string, string> {
  return {
    // Real sessions send the server-issued token. Without one (mock auth in
    // development and tests) fall back to a username-only Basic header.
    Authorization: token ? `Bearer ${token}` : `Basic ${btoa(username + ":")}`,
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

export function createApi(
  username: string,
  token?: string,
  onUnauthorized?: () => void,
) {
  const headers = () => getAuthHeaders(username, token);
  const check = (r: Response) => {
    if (r.status === 401 && token) onUnauthorized?.();
    return r;
  };

  return {
    get: <T>(path: string) =>
      fetch(`${API_BASE}${path}`, { headers: headers() }).then((r) =>
        handleResponse<T>(check(r)),
      ),

    post: <T>(path: string, body?: unknown) =>
      fetch(`${API_BASE}${path}`, {
        method: "POST",
        headers: headers(),
        body: body ? JSON.stringify(body) : undefined,
      }).then((r) => handleResponse<T>(check(r))),

    patch: <T>(path: string, body: unknown) =>
      fetch(`${API_BASE}${path}`, {
        method: "PATCH",
        headers: headers(),
        body: JSON.stringify(body),
      }).then((r) => handleResponse<T>(check(r))),

    delete: (path: string) =>
      fetch(`${API_BASE}${path}`, {
        method: "DELETE",
        headers: headers(),
      }).then((r) => {
        if (!r.ok) return handleResponse<never>(check(r));
      }),
  };
}

export type Api = ReturnType<typeof createApi>;

export function getCollection<T>(response: ODataResponse<T>): T[] {
  return response.value;
}

export interface Session {
  token: string;
  username: string;
  name: string;
}

export type AuthAction = "login" | "register" | "set-password";

export class AuthError extends ApiError {
  code?: string;

  constructor(status: number, message: string, code?: string) {
    super(status, message);
    this.name = "AuthError";
    this.code = code;
  }
}

export async function authRequest(
  action: AuthAction,
  username: string,
  password: string,
): Promise<Session> {
  const response = await fetch(`/auth/${action}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new AuthError(
      response.status,
      body.error ?? `HTTP ${response.status}`,
      body.code,
    );
  }
  return body as Session;
}

export async function changePassword(
  token: string,
  currentPassword: string,
  newPassword: string,
): Promise<Session> {
  const response = await fetch("/auth/change-password", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ currentPassword, newPassword }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new AuthError(
      response.status,
      body.error ?? `HTTP ${response.status}`,
      body.code,
    );
  }
  return body as Session;
}
