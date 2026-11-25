'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useActiveHouseholdId } from '@/hooks/use-active-household';
import { api } from '@/lib/api';
import { getActiveHouseholdId } from '@/lib/auth-client';
import { queryKeys } from '@/lib/query-keys';

export type CardBrand =
  | 'VISA'
  | 'MASTERCARD'
  | 'RUPAY'
  | 'AMEX'
  | 'DINERS'
  | 'DISCOVER'
  | 'OTHER';

export interface ServerCreditCard {
  id: string;
  name: string;
  brand: CardBrand;
  lastFour: string | null;
  creditLimitMinor: number;
  openingOwedMinor: number;
  statementDay: number;
  dueDay: number;
  /** Inactive cards keep their history but are not offered for new transactions. */
  isActive: boolean;
  position: number;
  /** Opening owed plus card spending, minus refunds and payments. */
  owedMinor: number;
}

/** Fields accepted when adding or editing a credit card. */
export interface CreditCardPayload {
  name: string;
  brand: CardBrand;
  lastFour: string | null;
  creditLimitMinor: number;
  openingOwedMinor: number;
  statementDay: number;
  dueDay: number;
}

/** Lists the household's credit cards with what is owed on each. */
export function useServerCreditCards() {
  const householdId = useActiveHouseholdId();

  return useQuery({
    queryKey: queryKeys.creditCards.list(householdId ?? undefined),
    enabled: !!householdId,
    queryFn: () =>
      api.get<ServerCreditCard[]>(
        `/api/households/${householdId}/credit-cards`,
      ),
  });
}

/** Refreshes queries that show card names or amounts owed. */
function invalidateCardData(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: queryKeys.creditCards.all() });
  qc.invalidateQueries({ queryKey: queryKeys.transactions.all() });
}

/** Adds a card, or edits the card with `id` when one is given. */
export function useSaveCreditCard() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, ...body }: CreditCardPayload & { id?: string }) => {
      if (id) return api.patch(`/api/credit-cards/${id}`, body);
      const householdId = getActiveHouseholdId();
      if (!householdId) {
        throw new Error('No active household. Sign in again.');
      }
      return api.post(`/api/households/${householdId}/credit-cards`, body);
    },
    onSuccess: () => invalidateCardData(qc),
  });
}

/** Makes a card active or inactive. */
export function useSetCreditCardActive() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.patch(`/api/credit-cards/${id}`, { isActive }),
    onSuccess: () => invalidateCardData(qc),
  });
}

/**
 * Deletes a card. The API refuses while transactions reference it unless
 * `withTransactions` is set, which deletes those transactions too.
 */
export function useDeleteCreditCard() {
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
        `/api/credit-cards/${id}${withTransactions ? '?withTransactions=true' : ''}`,
      ),
    onSuccess: () => {
      invalidateCardData(qc);
      // Deleted bill payments and card spending change accounts and envelopes.
      qc.invalidateQueries({ queryKey: queryKeys.accounts.all() });
      qc.invalidateQueries({ queryKey: queryKeys.budget.all() });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all() });
    },
  });
}
