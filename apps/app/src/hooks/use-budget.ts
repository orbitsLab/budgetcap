import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { EnvelopeSetWithEnvelopes } from '@/hooks/use-server-budget';
import { api } from '@/lib/api';
import { getActiveHouseholdId } from '@/lib/auth-client';
import { queryKeys } from '@/lib/query-keys';

// ── Types ───────────────────────────────────────────────────────────────────

export interface EnvelopeWithData {
  id: string;
  name: string;
  isArchived: boolean;
  position: number;
  allocatedPaise: number;
  spentPaise: number;
  transferredOutPaise: number;
  incomePaise: number;
  receivedTransferPaise: number;
  rolloverPaise: number;
  availablePaise: number;
  isGoal: boolean;
  goalAmountInPaise: number | null;
  goalDeadline: string | null;
  initialAmountInPaise: number;
}

export interface EnvelopeSetWithData {
  id: string;
  name: string;
  position: number;
  accountId: string | null;
  startsOnDay: number;
  envelopes: EnvelopeWithData[];
}

export interface DashboardSummary {
  toBudgetPaise: number;
  availablePaise: number;
  totalIncomePaise: number;
  /** Opening balances of accounts that start this month; budgetable, not income. */
  startingBalancePaise: number;
  totalAllocatedPaise: number;
  month: number;
  year: number;
}

// ── Mutation Hooks ──────────────────────────────────────────────────────────

/**
 * Refreshes budget and envelope queries, plus the ledger and reports that
 * show envelope names and allocations.
 */
function invalidateEnvelopeData(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: queryKeys.budget.all() });
  qc.invalidateQueries({ queryKey: queryKeys.envelopeSets.all() });
  qc.invalidateQueries({ queryKey: queryKeys.transactions.all() });
  qc.invalidateQueries({ queryKey: queryKeys.reports.all() });
}

/**
 * Create or replace an envelope allocation for a specific month
 */
export function useUpdateAllocation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      envelopeId,
      month,
      year,
      amountInPaise,
    }: {
      envelopeId: string;
      month: number;
      year: number;
      amountInPaise: number;
    }) =>
      api.put(`/api/envelopes/${envelopeId}/allocations`, {
        month,
        year,
        amountInPaise,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.budget.all() });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all() });
    },
  });
}

/**
 * Create a new envelope within an envelope set
 */
export function useCreateEnvelope() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      envelopeSetId,
      name,
      initialAmountInPaise = 0,
      isGoal = false,
      goalAmountInPaise,
      goalDeadline,
    }: {
      envelopeSetId: string;
      name: string;
      initialAmountInPaise?: number;
      isGoal?: boolean;
      goalAmountInPaise?: number | null;
      goalDeadline?: string | null;
    }) =>
      api.post<{ id: string }>(
        `/api/envelope-sets/${envelopeSetId}/envelopes`,
        {
          name,
          initialAmountInPaise,
          isGoal,
          goalAmountInPaise: goalAmountInPaise ?? null,
          goalDeadline: goalDeadline ?? null,
        },
      ),
    onSuccess: () => invalidateEnvelopeData(qc),
  });
}

/**
 * Update an envelope's name, group or default fill amount
 */
export function useUpdateEnvelope() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      envelopeId,
      ...body
    }: {
      envelopeId: string;
      name?: string;
      envelopeSetId?: string;
      initialAmountInPaise?: number;
      isArchived?: boolean;
      isGoal?: boolean;
      goalAmountInPaise?: number | null;
      goalDeadline?: string | null;
    }) => api.patch(`/api/envelopes/${envelopeId}`, body),
    onSuccess: () => invalidateEnvelopeData(qc),
  });
}

/**
 * Permanently delete an envelope; its transactions lose their envelope link
 */
export function useDeleteEnvelope() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (envelopeId: string) =>
      api.delete(`/api/envelopes/${envelopeId}`),
    onSuccess: () => invalidateEnvelopeData(qc),
  });
}

/**
 * Create an envelope set (group) in the active household
 */
export function useCreateEnvelopeSet() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      householdId,
      name,
    }: {
      householdId?: string;
      name: string;
    }) => {
      const resolvedId = householdId || getActiveHouseholdId();
      if (!resolvedId) {
        throw new Error('No active household. Sign in to the budget server.');
      }
      return api.post<{ id: string }>(
        `/api/households/${resolvedId}/envelope-sets`,
        { name },
      );
    },
    onSuccess: () => invalidateEnvelopeData(qc),
  });
}

/**
 * Rename or relink an envelope set
 */
export function useUpdateEnvelopeSet() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      envelopeSetId,
      ...body
    }: {
      envelopeSetId: string;
      name?: string;
      accountId?: string | null;
      startsOnDay?: number;
    }) => api.patch(`/api/envelope-sets/${envelopeSetId}`, body),
    onSuccess: () => invalidateEnvelopeData(qc),
  });
}

/**
 * Delete an envelope set and its envelopes
 */
export function useDeleteEnvelopeSet() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (envelopeSetId: string) =>
      api.delete(`/api/envelope-sets/${envelopeSetId}`),
    onSuccess: () => invalidateEnvelopeData(qc),
  });
}

/**
 * Save a new envelope order within a set. The envelope list cache is updated
 * straight away so the drag result shows without waiting for the server.
 */
export function useReorderEnvelopes() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      envelopeSetId,
      envelopeIds,
    }: {
      envelopeSetId: string;
      envelopeIds: string[];
    }) =>
      api.patch(`/api/envelope-sets/${envelopeSetId}/envelopes/reorder`, {
        items: envelopeIds.map((id, position) => ({ id, position })),
      }),
    onMutate: async ({ envelopeSetId, envelopeIds }) => {
      await qc.cancelQueries({ queryKey: queryKeys.envelopeSets.all() });
      const previous = qc.getQueriesData<EnvelopeSetWithEnvelopes[]>({
        queryKey: queryKeys.envelopeSets.all(),
      });
      qc.setQueriesData<EnvelopeSetWithEnvelopes[]>(
        { queryKey: queryKeys.envelopeSets.all() },
        (sets) =>
          sets?.map((set) =>
            set.id === envelopeSetId
              ? {
                  ...set,
                  envelopes: envelopeIds.flatMap(
                    (id) =>
                      set.envelopes.find((envelope) => envelope.id === id) ??
                      [],
                  ),
                }
              : set,
          ),
      );
      return { previous };
    },
    onError: (_error, _input, context) => {
      for (const [key, data] of context?.previous ?? []) {
        qc.setQueryData(key, data);
      }
    },
    onSettled: () => invalidateEnvelopeData(qc),
  });
}

/**
 * Bulk fill allocations across envelopes
 */
export function useFillAllAllocations() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      householdId,
      envelopeIds,
      month,
      year,
      mode,
    }: {
      householdId: string;
      envelopeIds: string[];
      month: number;
      year: number;
      mode: 'add' | 'set';
    }) =>
      api.post(`/api/households/${householdId}/allocations/fill-all`, {
        envelopeIds,
        month,
        year,
        mode,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.budget.all() });
      qc.invalidateQueries({ queryKey: queryKeys.reports.all() });
    },
  });
}
