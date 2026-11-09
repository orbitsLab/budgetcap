'use client';

import { useEffect } from 'react';
import {
  ACTIVE_HOUSEHOLD_STORAGE_KEY,
  CURRENT_USER_STORAGE_KEY,
  isDemoMode,
  saveSessionProfile,
} from '@/lib/auth-client';

interface SessionResponse {
  user?: { id?: string; name?: string | null; email?: string | null };
  householdId?: string | null;
}

/**
 * Mirrors the non-sensitive NextAuth session into localStorage so existing
 * components can render the user and household without a provider.
 */
export function SessionSync() {
  useEffect(() => {
    if (isDemoMode()) return;

    let cancelled = false;

    fetch('/api/auth/session')
      .then((res) => (res.ok ? res.json() : null))
      .then((session: SessionResponse | null) => {
        if (cancelled) return;

        if (session?.user?.id && session.user.email) {
          saveSessionProfile({
            user: {
              id: session.user.id,
              name: session.user.name ?? null,
              email: session.user.email,
            },
            householdId: session.householdId ?? null,
          });
          return;
        }

        localStorage.removeItem(CURRENT_USER_STORAGE_KEY);
        localStorage.removeItem(ACTIVE_HOUSEHOLD_STORAGE_KEY);
        window.dispatchEvent(new Event('budgetcap_auth_change'));
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
