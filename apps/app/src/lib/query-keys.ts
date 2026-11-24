export const queryKeys = {
  households: {
    all: () => ['households'] as const,
    list: () => [...queryKeys.households.all(), 'list'] as const,
    detail: (id: string) => [...queryKeys.households.all(), id] as const,
    members: (id: string) =>
      [...queryKeys.households.all(), id, 'members'] as const,
  },
  envelopeSets: {
    all: () => ['envelopeSets'] as const,
    byHousehold: (householdId: string) =>
      [...queryKeys.envelopeSets.all(), householdId] as const,
  },
  envelopes: {
    all: () => ['envelopes'] as const,
    detail: (id: string) => [...queryKeys.envelopes.all(), id] as const,
  },
  budget: {
    all: () => ['budget'] as const,
    byHousehold: (householdId: string, month: number, year: number) =>
      [...queryKeys.budget.all(), householdId, { month, year }] as const,
    summary: (householdId: string, month: number, year: number) =>
      [
        ...queryKeys.budget.all(),
        'summary',
        householdId,
        { month, year },
      ] as const,
  },
  accounts: {
    all: () => ['accounts'] as const,
    list: (householdId?: string) =>
      [...queryKeys.accounts.all(), 'list', householdId] as const,
    detail: (id: string) => [...queryKeys.accounts.all(), id] as const,
  },
  creditCards: {
    all: () => ['creditCards'] as const,
    list: (householdId?: string) =>
      [...queryKeys.creditCards.all(), 'list', householdId] as const,
  },
  transactions: {
    all: () => ['transactions'] as const,
    list: (householdId: string, filters?: Record<string, unknown>) =>
      [...queryKeys.transactions.all(), householdId, 'list', filters] as const,
  },
  reports: {
    all: () => ['reports'] as const,
    byHousehold: (householdId: string, month: number, year: number) =>
      [...queryKeys.reports.all(), householdId, { month, year }] as const,
  },
} as const;
