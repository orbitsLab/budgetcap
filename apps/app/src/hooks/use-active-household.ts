'use client';

import { useEffect, useState } from 'react';
import { getActiveHouseholdId } from '@/lib/auth-client';

/**
 * Tracks the active household id and re-reads it when the session sync writes
 * a new value.
 */
export function useActiveHouseholdId(): string | null {
  const [householdId, setHouseholdId] = useState<string | null>(null);

  useEffect(() => {
    function read() {
      setHouseholdId(getActiveHouseholdId());
    }

    read();
    window.addEventListener('budgetcap_auth_change', read);
    window.addEventListener('storage', read);

    return () => {
      window.removeEventListener('budgetcap_auth_change', read);
      window.removeEventListener('storage', read);
    };
  }, []);

  return householdId;
}
