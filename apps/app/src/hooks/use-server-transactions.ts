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
  /** Card the expense or refund was on; for a transfer, the card being paid. */
  creditCardId: string | null;
  date: string;
  type: 'INCOME' | 'EXPENSE' | 'TRANSFER';
  amountMinor: number;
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
  creditCard: RelatedResource | null;
}

/** Largest page the transactions endpoint accepts. */
const PAGE_SIZE = 200;

interface TransactionPage {
  transactions: ServerTransaction[];
  total: number;
}

/** Fields accepted when creating or replacing a transaction. */
export interface TransactionPayload {
  envelopeId?: string | null;
  toEnvelopeId?: string | null;
  accountId?: string | null;
  toAccountId?: string | null;
  creditCardId?: string | null;
  date: string;
  type: 'INCOME' | 'EXPENSE' | 'TRANSFER';
  amountMinor: number;
  payee?: string | null;
  notes?: string | null;
  isRecurring?: boolean;
  recurringDayOfMonth?: number | null;
}

/**
 * Lists household transactions, newest first. With a `limit` filter it loads
 * one page of that size; without one it loads every page.
 */
export function useServerTransactions(filters?: Record<string, unknown>) {
  const householdId = useActiveHouseholdId();

  return useQuery({
    queryKey: queryKeys.transactions.list(householdId ?? '', filters),
    enabled: !!householdId,
    queryFn: async () => {
      const { limit, ...rest } = filters ?? {};
      const fetchPage = (pageLimit: number, offset: number) => {
        const queryParams = new URLSearchParams();
        for (const [key, value] of Object.entries(rest)) {
          if (value !== undefined && value !== null && value !== 'all') {
            queryParams.append(key, String(value));
          }
        }
        queryParams.set('limit', String(pageLimit));
        queryParams.set('offset', String(offset));
        return api.get<TransactionPage>(
          `/api/households/${householdId}/transactions?${queryParams.toString()}`,
        );
      };

      if (typeof limit === 'number') {
        return (await fetchPage(limit, 0)).transactions;
      }

      const transactions: ServerTransaction[] = [];
      let total = Number.POSITIVE_INFINITY;
      while (transactions.length < total) {
        const page = await fetchPage(PAGE_SIZE, transactions.length);
        transactions.push(...page.transactions);
        total = page.total;
        if (page.transactions.length === 0) break;
      }
      return transactions;
    },
  });
}

/** Refreshes every query that a transaction change can affect. */
function invalidateTransactionData(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: queryKeys.transactions.all() });
  qc.invalidateQueries({ queryKey: queryKeys.budget.all() });
  qc.invalidateQueries({ queryKey: queryKeys.reports.all() });
  qc.invalidateQueries({ queryKey: queryKeys.accounts.all() });
  qc.invalidateQueries({ queryKey: queryKeys.creditCards.all() });
}

export function useCreateTransaction() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (
      payload: TransactionPayload & { householdId?: string },
    ) => {
      const { householdId: override, ...body } = payload;
      const householdId = override || getActiveHouseholdId();
      if (!householdId) {
        throw new Error('No active household. Sign in again.');
      }
      return api.post(`/api/households/${householdId}/transactions`, body);
    },
    onSuccess: () => invalidateTransactionData(qc),
  });
}

/** Replaces a transaction; the API expects every field, not a partial update. */
export function useUpdateTransaction() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...body }: TransactionPayload & { id: string }) =>
      api.patch(`/api/transactions/${id}`, body),
    onSuccess: () => invalidateTransactionData(qc),
  });
}

export function useDeleteTransaction() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete(`/api/transactions/${id}`),
    onSuccess: () => invalidateTransactionData(qc),
  });
}
