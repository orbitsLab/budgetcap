import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { getActiveHouseholdId } from '@/lib/auth-client';
import { queryKeys } from '@/lib/query-keys';

// ── Types ───────────────────────────────────────────────────────────────────

export interface HouseholdSummary {
  id: string;
  name: string;
  role?: 'OWNER' | 'MEMBER';
  currency?: string;
}

export interface EnvelopeWithData {
  id: string;
  name: string;
  isArchived: boolean;
  position: number;
  allocatedPaise: number;
  spentPaise: number;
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
  totalAllocatedPaise: number;
  month: number;
  year: number;
}

// ── Query Hooks ─────────────────────────────────────────────────────────────

/**
 * Fetch all households for the authenticated user
 */
export function useHouseholds() {
  return useQuery({
    queryKey: queryKeys.households.list(),
    queryFn: () => api.get<HouseholdSummary[]>('/api/households'),
  });
}

/**
 * Fetch envelope sets enriched with allocation and spending data for a month
 */
export function useBudget(
  householdId: string | undefined,
  month: number,
  year: number,
) {
  return useQuery({
    queryKey: queryKeys.budget.byHousehold(householdId ?? '', month, year),
    queryFn: () =>
      api.get<EnvelopeSetWithData[]>(
        `/api/households/${householdId}/budget?month=${month}&year=${year}`,
      ),
    enabled: !!householdId,
  });
}

/**
 * Fetch dashboard summary (Ready to Budget, Income, Total Allocated) for a month
 */
export function useBudgetSummary(
  householdId: string | undefined,
  month: number,
  year: number,
) {
  return useQuery({
    queryKey: queryKeys.budget.summary(householdId ?? '', month, year),
    queryFn: () =>
      api.get<DashboardSummary>(
        `/api/households/${householdId}/dashboard-summary?month=${month}&year=${year}`,
      ),
    enabled: !!householdId,
  });
}

// ── Mutation Hooks ──────────────────────────────────────────────────────────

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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.budget.all() });
      qc.invalidateQueries({ queryKey: queryKeys.envelopeSets.all() });
    },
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.budget.all() });
      qc.invalidateQueries({ queryKey: queryKeys.envelopeSets.all() });
    },
  });
}

/**
 * Archive an envelope on the server
 */
export function useDeleteEnvelope() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (envelopeId: string) =>
      api.delete(`/api/envelopes/${envelopeId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.budget.all() });
      qc.invalidateQueries({ queryKey: queryKeys.envelopeSets.all() });
    },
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.budget.all() });
      qc.invalidateQueries({ queryKey: queryKeys.envelopeSets.all() });
    },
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.budget.all() });
      qc.invalidateQueries({ queryKey: queryKeys.envelopeSets.all() });
    },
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
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.budget.all() });
      qc.invalidateQueries({ queryKey: queryKeys.envelopeSets.all() });
    },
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
    },
  });
}
