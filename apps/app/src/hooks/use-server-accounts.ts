'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useActiveHouseholdId } from '@/hooks/use-active-household';
import { api } from '@/lib/api';
import { getActiveHouseholdId } from '@/lib/auth-client';
import { queryKeys } from '@/lib/query-keys';

export interface ServerAccount {
  id: string;
  householdId: string;
  name: string;
  type: 'CHECKING' | 'SAVINGS' | 'CASH';
  openingBalanceMinor: number;
  balanceMinor: number;
  isDefault: boolean;
  /** Inactive accounts keep their history but are not offered for new transactions. */
  isActive: boolean;
  position: number;
}

export function useServerAccounts() {
  const householdId = useActiveHouseholdId();

  return useQuery({
    queryKey: queryKeys.accounts.list(householdId ?? undefined),
    enabled: !!householdId,
    queryFn: () =>
      api.get<ServerAccount[]>(`/api/households/${householdId}/accounts`),
  });
}

export function useCreateServerAccount() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      name: string;
      type: 'CHECKING' | 'SAVINGS' | 'CASH';
      openingBalanceMinor: number;
    }) => {
      const householdId = getActiveHouseholdId();
      if (!householdId) {
        throw new Error('No active household. Sign in again.');
      }
      return api.post<{ id: string }>(
        `/api/households/${householdId}/accounts`,
        payload,
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.accounts.all() });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all() });
    },
  });
}

/** Refreshes queries that show account names or balances. */
function invalidateAccountData(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: queryKeys.accounts.all() });
  qc.invalidateQueries({ queryKey: queryKeys.reports.all() });
  qc.invalidateQueries({ queryKey: queryKeys.transactions.all() });
}

export function useUpdateServerAccount() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: {
      id: string;
      name?: string;
      type?: ServerAccount['type'];
      openingBalanceMinor?: number;
      isActive?: boolean;
    }) => api.patch(`/api/accounts/${id}`, body),
    onSuccess: () => invalidateAccountData(qc),
  });
}

export function useSetDefaultAccount() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.patch(`/api/accounts/${id}/default`),
    onSuccess: () => invalidateAccountData(qc),
  });
}

/**
 * Deletes an account. The API refuses while transactions reference it unless
 * `withTransactions` is set, which deletes those transactions too.
 */
export function useDeleteServerAccount() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      withTransactions = false,
    }: {
      id: string;
      withTransactions?: boolean;
    }) =>
      api.delete(
        `/api/accounts/${id}${withTransactions ? '?withTransactions=true' : ''}`,
      ),
    onSuccess: () => {
      invalidateAccountData(qc);
      // Deleted transfers and bill payments change envelopes and cards too.
      qc.invalidateQueries({ queryKey: queryKeys.budget.all() });
      qc.invalidateQueries({ queryKey: queryKeys.creditCards.all() });
    },
  });
}
