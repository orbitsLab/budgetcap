'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useActiveHouseholdId } from '@/hooks/use-active-household';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';
import type {
  DashboardSummary,
  EnvelopeSetWithData,
  EnvelopeWithData,
} from './use-budget';

export type ServerEnvelope = EnvelopeWithData;
export type ServerEnvelopeSet = EnvelopeSetWithData;

export interface Envelope {
  id: string;
  envelopeSetId: string;
  name: string;
  isArchived: boolean;
  position: number;
  isGoal: boolean;
  goalAmountInPaise: number | null;
  goalDeadline: string | null;
  initialAmountInPaise: number;
  createdAt: string;
}

export interface EnvelopeSetWithEnvelopes {
  id: string;
  householdId: string;
  accountId: string | null;
  name: string;
  position: number;
  startsOnDay: number;
  createdAt: string;
  envelopes: Envelope[];
}

/**
 * Fetch envelope sets with every envelope, including archived ones.
 */
export function useServerEnvelopeSets() {
  const householdId = useActiveHouseholdId();

  return useQuery({
    queryKey: queryKeys.envelopeSets.byHousehold(householdId ?? ''),
    enabled: !!householdId,
    queryFn: () =>
      api.get<EnvelopeSetWithEnvelopes[]>(
        `/api/households/${householdId}/envelope-sets`,
      ),
  });
}

/**
 * Fetch budget envelope sets for a month.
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
    placeholderData: keepPreviousData,
    queryFn: () =>
      api.get<EnvelopeSetWithData[]>(
        `/api/households/${householdId}/budget?month=${month}&year=${year}`,
      ),
  });
}

/**
 * Fetch the dashboard budget summary for a month.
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
    placeholderData: keepPreviousData,
    queryFn: () =>
      api.get<DashboardSummary>(
        `/api/households/${householdId}/dashboard-summary?month=${month}&year=${year}`,
      ),
  });
}
