const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1";
const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL ?? "http://localhost:5000/api/auth";

export type ApiEnvelope<T> = { success: boolean; message: string; data: T; meta?: Record<string, unknown> };
export type ApiRequestInit = RequestInit & { auth?: "required" };

async function getBearerToken(): Promise<string> {
  const response = await fetch(`${authBaseUrl}/token`, {
    credentials: "include",
    cache: "no-store"
  });
  if (!response.ok) throw new Error("Sign in is required to make this request");

  const body = await response.json() as { token?: unknown };
  if (typeof body.token !== "string" || !body.token) {
    throw new Error("Authentication did not return a valid access token");
  }
  return body.token;
}

export async function apiFetch(path: string, options: ApiRequestInit = {}): Promise<Response> {
  const { auth, ...requestOptions } = options;
  const headers = new Headers(requestOptions.headers);
  if (auth === "required") headers.set("Authorization", `Bearer ${await getBearerToken()}`);
  if (!headers.has("Content-Type") && !(typeof FormData !== "undefined" && requestOptions.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(`${apiBaseUrl}${path}`, {
    ...requestOptions,
    headers,
    credentials: "include",
    cache: "no-store"
  });
}

export async function apiRequest<T>(path: string, options: ApiRequestInit = {}): Promise<ApiEnvelope<T>> {
  const response = await apiFetch(path, options);
  const body = (await response.json()) as ApiEnvelope<T> & { errorSources?: Array<{ path: string; message: string }> };
  if (!response.ok) {
    const detail = body.errorSources?.map((item) => `${item.path}: ${item.message}`).join(", ");
    throw new Error(detail ? `${body.message}: ${detail}` : body.message);
  }
  return body;
}

