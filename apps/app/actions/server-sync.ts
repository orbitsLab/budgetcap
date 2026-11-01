'use server';

/**
 * Server action to obtain an API access token for the backend server
 * when a user logs in or starts a session.
 */
export async function getBackendTokenForUser(email: string, password?: string) {
  const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

  try {
    if (password) {
      // Direct login against backend
      const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (res.ok) {
        return await res.json();
      }
    }

    return null;
  } catch (err) {
    console.warn('Backend server unreachable during token exchange:', err);
    return null;
  }
}
