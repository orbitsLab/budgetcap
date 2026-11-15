'use client';

import { useQuery } from '@tanstack/react-query';
import { useActiveHouseholdId } from '@/hooks/use-active-household';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/query-keys';

export interface ReportTransaction {
  id: string;
  type: 'INCOME' | 'EXPENSE' | 'TRANSFER';
  amountInPaise: number;
  date: string;
  envelopeId: string | null;
  toEnvelopeId: string | null;
  accountId: string | null;
  toAccountId: string | null;
  payee: string | null;
  notes: string | null;
}

export interface ReportEnvelope {
  id: string;
  envelopeSetId: string;
  name: string;
  isGoal: boolean;
  goalAmountInPaise: number | null;
  goalDeadline: string | null;
}

export interface ReportsPayload {
  currentMonth: number;
  currentYear: number;
  accounts: Array<{
    id: string;
    name: string;
    type: 'CHECKING' | 'SAVINGS' | 'CASH';
    openingBalanceInPaise: number;
    balanceInPaise: number;
  }>;
  envelopeSets: Array<{
    id: string;
    name: string;
    accountId: string | null;
    startsOnDay: number;
    envelopes: ReportEnvelope[];
  }>;
  allocations: Array<{
    id: string;
    envelopeId: string;
    month: number;
    year: number;
    amountInPaise: number;
  }>;
  transactions: ReportTransaction[];
}

/**
 * Fetch the all-time household report payload for a selected month.
 */
export function useServerReports(
  month: number = new Date().getMonth() + 1,
  year: number = new Date().getFullYear(),
) {
  const householdId = useActiveHouseholdId();

  return useQuery({
    queryKey: queryKeys.reports.byHousehold(householdId ?? '', month, year),
    enabled: !!householdId,
    queryFn: () =>
      api.get<ReportsPayload>(
        `/api/households/${householdId}/reports?month=${month}&year=${year}`,
      ),
  });
}
