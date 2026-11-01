'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { getActiveHouseholdId } from '@/lib/auth-client';
import { queryKeys } from '@/lib/query-keys';

export interface ServerAccount {
  id: string;
  householdId: string;
  name: string;
  type: 'CHECKING' | 'SAVINGS' | 'CASH';
  openingBalanceInPaise: number;
  balanceInPaise: number;
  isDefault: boolean;
  position: number;
}

export function useServerAccounts() {
  const householdId = getActiveHouseholdId() || 'household-mock';

  return useQuery({
    queryKey: queryKeys.accounts.list(householdId),
    queryFn: async () => {
      try {
        return await api.get<ServerAccount[]>(
          `/api/households/${householdId}/accounts`,
        );
      } catch (err) {
        console.warn(
          'Backend /accounts unreachable, using seed fallback:',
          err,
        );
        return null;
      }
    },
    retry: 1,
  });
}

export function useCreateServerAccount() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      name: string;
      type: 'CHECKING' | 'SAVINGS' | 'CASH';
      openingBalanceInPaise: number;
      isDefault?: boolean;
    }) => {
      const householdId = getActiveHouseholdId() || 'household-mock';
      return api.post(`/api/households/${householdId}/accounts`, payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.accounts.all() });
    },
  });
}
