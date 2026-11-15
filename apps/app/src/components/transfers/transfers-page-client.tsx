'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { cn } from '@budgetcap/ui/lib/utils';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { TransactionTable } from '@/components/transactions/transaction-table';
import { useServerAccounts } from '@/hooks/use-server-accounts';
import { useServerBudget } from '@/hooks/use-server-budget';
import { useServerTransactions } from '@/hooks/use-server-transactions';
import { EnvelopeBalancesSidebar } from './envelope-balances-sidebar';
import { EnvelopeTransferForm } from './envelope-transfer-form';
import { LogTransactionForm } from './log-transaction-form';

type Tab = 'log' | 'transfer' | 'history';

const tabs: { value: Tab; label: string }[] = [
  { value: 'log', label: 'Log transaction' },
  { value: 'transfer', label: 'Envelope transfer' },
  { value: 'history', label: 'Ledger' },
];

export function TransfersPageClient() {
  const [tab, setTab] = useState<Tab>('log');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const accountsQuery = useServerAccounts();
  const budgetQuery = useServerBudget();
  const transactionsQuery = useServerTransactions({ limit: 200 });

  const envelopes = useMemo(
    () => (budgetQuery.data ?? []).flatMap((set) => set.envelopes),
    [budgetQuery.data],
  );

  const accounts = accountsQuery.data ?? [];
  const transactions = transactionsQuery.data ?? [];
  const isPending =
    accountsQuery.isPending ||
    budgetQuery.isPending ||
    transactionsQuery.isPending;
  const isError =
    accountsQuery.isError || budgetQuery.isError || transactionsQuery.isError;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Transfers"
        description="Log spending and income, or move money between envelopes."
      />

      {isError ? (
        <ErrorState
          message="Transfers could not be loaded."
          onRetry={() => {
            accountsQuery.refetch();
            budgetQuery.refetch();
            transactionsQuery.refetch();
          }}
        />
      ) : isPending ? (
        <Skeleton className="h-80 w-full rounded-xl" />
      ) : (
        <div className="flex flex-col gap-6">
          <div className="flex w-fit rounded-lg bg-muted p-1">
            {tabs.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={tab === item.value}
                onClick={() => setTab(item.value)}
                className={cn(
                  'rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
                  tab === item.value
                    ? 'bg-background text-accent-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {item.label}
                {item.value === 'history' ? ` (${transactions.length})` : ''}
              </button>
            ))}
          </div>

          {tab === 'log' && (
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
              <LogTransactionForm accounts={accounts} envelopes={envelopes} />
              <EnvelopeBalancesSidebar envelopes={envelopes} />
            </div>
          )}

          {tab === 'transfer' && (
            <div className="mx-auto w-full max-w-2xl">
              {envelopes.length < 2 ? (
                <EmptyState
                  variant="budgets"
                  title="Two envelopes are needed"
                  description="Create at least two envelopes before moving money between them."
                />
              ) : (
                <EnvelopeTransferForm envelopes={envelopes} />
              )}
            </div>
          )}

          {tab === 'history' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base font-medium">
                  Transaction ledger
                </CardTitle>
                <CardDescription>
                  All income, spending, and envelope transfers.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <TransactionTable
                  transactions={transactions}
                  expandedId={expandedId}
                  setExpandedId={setExpandedId}
                  selectable={false}
                />
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
