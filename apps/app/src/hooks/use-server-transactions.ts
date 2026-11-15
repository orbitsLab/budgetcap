'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useActiveHouseholdId } from '@/hooks/use-active-household';
import { api } from '@/lib/api';
import { getActiveHouseholdId } from '@/lib/auth-client';
import { queryKeys } from '@/lib/query-keys';

export interface RelatedResource {
  id: string;
  name: string;
}

export interface ServerTransaction {
  id: string;
  householdId: string;
  envelopeId: string | null;
  toEnvelopeId: string | null;
  accountId: string | null;
  toAccountId: string | null;
  date: string;
  type: 'INCOME' | 'EXPENSE' | 'TRANSFER';
  amountInPaise: number;
  payee: string | null;
  notes: string | null;
  isRecurring: boolean;
  recurringDayOfMonth: number | null;
  recurringParentId: string | null;
  recurringPeriod: string | null;
  envelope: RelatedResource | null;
  toEnvelope: RelatedResource | null;
  account: RelatedResource | null;
  toAccount: RelatedResource | null;
}

export function useServerTransactions(filters?: Record<string, unknown>) {
  const householdId = useActiveHouseholdId();

  return useQuery({
    queryKey: queryKeys.transactions.list(householdId ?? '', filters),
    enabled: !!householdId,
    queryFn: async () => {
      const queryParams = new URLSearchParams();
      if (filters) {
        for (const [key, value] of Object.entries(filters)) {
          if (value !== undefined && value !== null && value !== 'all') {
            queryParams.append(key, String(value));
          }
        }
      }
      const queryString = queryParams.toString()
        ? `?${queryParams.toString()}`
        : '';
      const response = await api.get<{ transactions: ServerTransaction[] }>(
        `/api/households/${householdId}/transactions${queryString}`,
      );
      return response.transactions;
    },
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
      isRecurring?: boolean;
      recurringDayOfMonth?: number | null;
    }) => {
      const { householdId: override, ...body } = payload;
      const householdId = override || getActiveHouseholdId();
      if (!householdId) {
        throw new Error('No active household. Sign in again.');
      }
      return api.post(`/api/households/${householdId}/transactions`, body);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.transactions.all() });
      qc.invalidateQueries({ queryKey: queryKeys.budget.all() });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all() });
    },
  });
}
