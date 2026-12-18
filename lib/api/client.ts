const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000/api/v1";

export type ApiEnvelope<T> = { success: boolean; message: string; data: T; meta?: Record<string, unknown> };

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<ApiEnvelope<T>> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
    credentials: "include",
    cache: "no-store"
  });
  const body = (await response.json()) as ApiEnvelope<T> & { errorSources?: Array<{ path: string; message: string }> };
  if (!response.ok) {
    const detail = body.errorSources?.map((item) => `${item.path}: ${item.message}`).join(", ");
    throw new Error(detail ? `${body.message}: ${detail}` : body.message);
  }
  return body;
}

