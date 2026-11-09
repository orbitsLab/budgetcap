'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useActiveHouseholdId } from '@/hooks/use-active-household';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import {
  type DashboardSummary,
  type EnvelopeSetWithData,
  type EnvelopeWithData,
  type HouseholdSummary,
} from './use-budget';

export type ServerEnvelope = EnvelopeWithData;
export type ServerEnvelopeSet = EnvelopeSetWithData;

/**
 * Fetch all households for the authenticated user
 */
export function useServerHouseholds() {
  return useQuery({
    queryKey: queryKeys.households.list(),
    queryFn: async () => {
      try {
        return await api.get<HouseholdSummary[]>('/api/households');
      } catch (err) {
        console.warn('Backend server unreachable, using local fallback:', err);
        return [
          {
            id: 'household-mock',
            name: 'Primary Household',
            role: 'OWNER' as const,
          },
        ];
      }
    },
    retry: 1,
  });
}

/**
 * Fetch budget envelope sets for month/year with graceful fallback
 */
export function useServerBudget(
  month: number = new Date().getMonth() + 1,
  year: number = new Date().getFullYear(),
  householdIdOverride?: string,
) {
  const activeHouseholdId = useActiveHouseholdId();
  const householdId = householdIdOverride || activeHouseholdId;

  return useQuery({
    queryKey: queryKeys.budget.byHousehold(householdId ?? '', month, year),
    enabled: !!householdId,
    queryFn: async () => {
      if (!householdId) return null;

      try {
        return await api.get<EnvelopeSetWithData[]>(
          `/api/households/${householdId}/budget?month=${month}&year=${year}`,
        );
      } catch (err) {
        console.warn(
          'Backend /budget unreachable, using seed data fallback:',
          err,
        );
        return null;
      }
    },
    retry: 1,
  });
}

/**
 * Fetch dashboard budget summary (To Budget, Income, Total Allocated)
 */
export function useServerBudgetSummary(
  month: number,
  year: number,
  householdIdOverride?: string,
) {
  const activeHouseholdId = useActiveHouseholdId();
  const householdId = householdIdOverride || activeHouseholdId;

  return useQuery({
    queryKey: queryKeys.budget.summary(householdId ?? '', month, year),
    enabled: !!householdId,
    queryFn: async () => {
      if (!householdId) return null;

      try {
        return await api.get<DashboardSummary>(
          `/api/households/${householdId}/dashboard-summary?month=${month}&year=${year}`,
        );
      } catch (err) {
        console.warn('Backend /dashboard-summary unreachable:', err);
        return null;
      }
    },
    retry: 1,
  });
}

/**
 * Save monthly allocation for an envelope on the backend server
 */
export function useUpdateAllocation() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
      envelopeId,
      month,
      year,
      amountInPaise,
    }: {
      envelopeId: string;
      month: number;
      year: number;
      amountInPaise: number;
    }) => {
      return api.put(`/api/envelopes/${envelopeId}/allocations`, {
        month,
        year,
        amountInPaise,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.budget.all() });
    },
  });
}

/**
 * Auto-distribute surplus / fill all allocations
 */
export function useFillAllAllocations() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({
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
    }) => {
      return api.post(`/api/households/${householdId}/allocations/fill-all`, {
        envelopeIds,
        month,
        year,
        mode,
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.budget.all() });
    },
  });
}
