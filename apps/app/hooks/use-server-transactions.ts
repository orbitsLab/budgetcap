'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { getActiveHouseholdId } from '@/lib/auth-client';
import { queryKeys } from '@/lib/query-keys';

export interface ServerTransaction {
  id: string;
  householdId: string;
  envelopeId: string | null;
  accountId: string | null;
  date: string;
  type: 'INCOME' | 'EXPENSE' | 'TRANSFER';
  amountInPaise: number;
  payee: string | null;
  notes: string | null;
  isRecurring: boolean;
}

export function useServerTransactions(filters?: Record<string, unknown>) {
  const householdId = getActiveHouseholdId() || 'household-mock';

  return useQuery({
    queryKey: queryKeys.transactions.list(householdId, filters),
    queryFn: async () => {
      try {
        const queryParams = new URLSearchParams();
        if (filters) {
          Object.entries(filters).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== 'all') {
              queryParams.append(k, String(v));
            }
          });
        }
        const qs = queryParams.toString() ? `?${queryParams.toString()}` : '';
        const res = await api.get<{ items: ServerTransaction[] }>(
          `/api/households/${householdId}/transactions${qs}`,
        );
        return res?.items ?? [];
      } catch (err) {
        console.warn(
          'Backend /transactions unreachable, using seed fallback:',
          err,
        );
        return null;
      }
    },
    retry: 1,
  });
}

export function useCreateTransaction() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      householdId?: string;
      envelopeId?: string;
      accountId?: string;
      date: string;
      type: 'INCOME' | 'EXPENSE' | 'TRANSFER';
      amountInPaise: number;
      payee?: string;
      notes?: string;
    }) => {
      const householdId =
        payload.householdId || getActiveHouseholdId() || 'household-mock';
      return api.post(`/api/households/${householdId}/transactions`, payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.transactions.all() });
      qc.invalidateQueries({ queryKey: queryKeys.budget.all() });
    },
  });
}
