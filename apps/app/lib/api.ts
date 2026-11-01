// Client-side and server-side API fetch utility with JWT support and automatic token refresh

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8080';

export const TOKEN_STORAGE_KEY = 'budgetcap_token';
export const REFRESH_TOKEN_STORAGE_KEY = 'budgetcap_refresh_token';

/**
 * Retrieve the current JWT token from localStorage (client) or env fallback.
 */
export function getAuthToken(): string | null {
  if (typeof window !== 'undefined') {
    const stored = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (stored) return stored;
  }
  return process.env.NEXT_PUBLIC_JWT_TOKEN || null;
}

/**
 * Set or update the JWT token in localStorage.
 */
export function setAuthToken(token: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  }
}

/**
 * Clear the JWT token.
 */
export function clearAuthToken(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

let refreshPromise: Promise<string | null> | null = null;

/**
 * Intercept 401 and attempt rotating the refresh token to acquire a new access token.
 */
async function refreshAccessToken(): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY);
  if (!refreshToken) return null;

  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      if (!res.ok) {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        localStorage.removeItem(REFRESH_TOKEN_STORAGE_KEY);
        localStorage.removeItem('budgetcap_current_user');
        localStorage.removeItem('budgetcap_active_household');
        window.dispatchEvent(new Event('budgetcap_auth_change'));
        return null;
      }

      const data = await res.json();
      if (data?.accessToken) {
        localStorage.setItem(TOKEN_STORAGE_KEY, data.accessToken);
        if (data.refreshToken) {
          localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, data.refreshToken);
        }
        return data.accessToken as string;
      }
      return null;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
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

async function apiFetch<T>(
  endpoint: string,
  init?: RequestInit,
  isRetry = false,
): Promise<T> {
  const token = getAuthToken();
  const url =
    endpoint.startsWith('http://') || endpoint.startsWith('https://')
      ? endpoint
      : `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init?.headers as Record<string, string>),
  };

  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res = await fetch(url, { ...init, headers });

  const isAuthEndpoint =
    endpoint.includes('/auth/login') || endpoint.includes('/auth/refresh');

  if (res.status === 401 && !isRetry && !isAuthEndpoint) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers.Authorization = `Bearer ${newToken}`;
      res = await fetch(url, { ...init, headers });
    }
  }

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
