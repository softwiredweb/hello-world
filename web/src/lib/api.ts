export class ApiError extends Error {}

interface Options {
  method?: string;
  body?: unknown;
  /** Redirect to /login on a 401 (default true). */
  redirectOn401?: boolean;
}

/** Call the JSON API. Throws ApiError with the server's message on failure. */
export async function api<T = unknown>(path: string, opts: Options = {}): Promise<T> {
  const { method = 'GET', body, redirectOn401 = true } = opts;
  const res = await fetch('/api' + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 401 && redirectOn401) {
    if (location.pathname !== '/login') location.href = '/login';
    throw new ApiError('Not authenticated');
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data
        ? String((data as { error: unknown }).error)
        : res.statusText;
    throw new ApiError(message);
  }
  return data as T;
}
