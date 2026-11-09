'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useActiveHouseholdId } from '@/hooks/use-active-household';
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
  const householdId = useActiveHouseholdId();

  return useQuery({
    queryKey: queryKeys.transactions.list(householdId ?? '', filters),
    enabled: !!householdId,
    queryFn: async () => {
      if (!householdId) return null;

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
        const res = await api.get<{ transactions: ServerTransaction[] }>(
          `/api/households/${householdId}/transactions${qs}`,
        );
        return res?.transactions ?? [];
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
      toEnvelopeId?: string;
      accountId?: string;
      toAccountId?: string;
      date: string;
      type: 'INCOME' | 'EXPENSE' | 'TRANSFER';
      amountInPaise: number;
      payee?: string;
      notes?: string;
    }) => {
      const { householdId: override, ...body } = payload;
      const householdId = override || getActiveHouseholdId();
      if (!householdId) {
        throw new Error('No active household. Sign in to the budget server.');
      }
      return api.post(`/api/households/${householdId}/transactions`, body);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.transactions.all() });
      qc.invalidateQueries({ queryKey: queryKeys.budget.all() });
    },
  });
}
