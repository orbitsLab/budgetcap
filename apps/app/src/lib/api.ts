// Same-origin API client. Requests go through /api/proxy, which attaches the
// bearer token and refreshes it server-side; this module never sees credentials.

const API_BASE_URL = '/api/proxy';

/**
 * Maps an API path onto the same-origin proxy.
 *
 * @param endpoint API path such as `/api/transactions`.
 * @returns The proxied URL.
 */
function normalizeEndpoint(endpoint: string): string {
  if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
    return endpoint;
  }

  const path = endpoint.startsWith('/api/') ? endpoint.slice(4) : endpoint;
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

async function extractErrorMessage(res: Response): Promise<string> {
  try {
    const errorJson = await res.json();
    if (Array.isArray(errorJson?.message)) {
      return errorJson.message.join(', ');
    }
    if (errorJson?.message) {
      return errorJson.message;
    }
  } catch {
    // Non-JSON error body
  }
  return `API error ${res.status}`;
}

async function apiFetch<T>(endpoint: string, init?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init?.headers as Record<string, string>),
  };

  const res = await fetch(normalizeEndpoint(endpoint), {
    ...init,
    headers,
    credentials: 'same-origin',
  });

  if (!res.ok) {
    throw new Error(await extractErrorMessage(res));
  }

  if (res.status === 204) {
    return {} as T;
  }

  return res.json() as Promise<T>;
}

export const api = {
  get: <T>(url: string, init?: RequestInit) =>
    apiFetch<T>(url, { method: 'GET', ...init }),
  post: <T>(url: string, body?: unknown, init?: RequestInit) =>
    apiFetch<T>(url, {
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
      ...init,
    }),
  put: <T>(url: string, body?: unknown, init?: RequestInit) =>
    apiFetch<T>(url, {
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
      ...init,
    }),
  patch: <T>(url: string, body?: unknown, init?: RequestInit) =>
    apiFetch<T>(url, {
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
      ...init,
    }),
  delete: <T>(url: string, init?: RequestInit) =>
    apiFetch<T>(url, { method: 'DELETE', ...init }),
};
