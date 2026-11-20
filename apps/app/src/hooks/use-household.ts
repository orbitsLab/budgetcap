'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useActiveHouseholdId } from '@/hooks/use-active-household';
import { api } from '@/lib/api';
import type { Currency } from '@/lib/currency';
import { queryKeys } from '@/lib/query-keys';

export type HouseholdRole = 'OWNER' | 'MEMBER';

export interface Household {
  id: string;
  name: string;
  ownerId: string;
  /** Currency every amount is recorded in; null until one is chosen. */
  currency: Currency | null;
  role: HouseholdRole;
  memberCount: number;
}

export interface HouseholdMember {
  userId: string;
  name: string | null;
  email: string;
  role: HouseholdRole;
  joinedAt: string;
}

/** The active household, including the current user's role in it. */
export function useHousehold() {
  const householdId = useActiveHouseholdId();

  return useQuery({
    queryKey: queryKeys.households.detail(householdId ?? ''),
    enabled: !!householdId,
    queryFn: () => api.get<Household>(`/api/households/${householdId}`),
  });
}

export function useHouseholdMembers() {
  const householdId = useActiveHouseholdId();

  return useQuery({
    queryKey: queryKeys.households.members(householdId ?? ''),
    enabled: !!householdId,
    queryFn: () =>
      api.get<HouseholdMember[]>(`/api/households/${householdId}/members`),
  });
}

export function useRenameHousehold() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      householdId,
      name,
    }: {
      householdId: string;
      name: string;
    }) => api.patch(`/api/households/${householdId}`, { name }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: queryKeys.households.all() }),
  });
}

/** Sets the household's currency. The server accepts this only once. */
export function useSetHouseholdCurrency() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      householdId,
      currency,
    }: {
      householdId: string;
      currency: Currency;
    }) => api.patch(`/api/households/${householdId}`, { currency }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: queryKeys.households.all() }),
  });
}

/** Adds an already-registered user to the household by email. */
export function useAddHouseholdMember() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      householdId,
      email,
    }: {
      householdId: string;
      email: string;
    }) =>
      api.post<HouseholdMember>(`/api/households/${householdId}/members`, {
        email,
      }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: queryKeys.households.all() }),
  });
}

export function useRemoveHouseholdMember() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      householdId,
      userId,
    }: {
      householdId: string;
      userId: string;
    }) => api.delete(`/api/households/${householdId}/members/${userId}`),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: queryKeys.households.all() }),
  });
}
