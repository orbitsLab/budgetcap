'use client';

import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { useMemo, useState } from 'react';
import { AccountCard } from '@/components/accounts/account-grid';
import { AccountSummary } from '@/components/accounts/account-summary';
import { AddAccount } from '@/components/accounts/add-account';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import {
  type ServerAccount,
  useServerAccounts,
} from '@/hooks/use-server-accounts';

type Filter = 'ALL' | ServerAccount['type'];

const filters: { value: Filter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  { value: 'CHECKING', label: 'Checking' },
  { value: 'SAVINGS', label: 'Savings' },
  { value: 'CASH', label: 'Cash' },
];

const summarySkeletons = ['summary-1', 'summary-2', 'summary-3'];

export function AccountsPageClient() {
  const [filter, setFilter] = useState<Filter>('ALL');
  const { data: accounts, isPending, isError, refetch } = useServerAccounts();

  const visible = useMemo(() => {
    if (!accounts) return [];
    return filter === 'ALL'
      ? accounts
      : accounts.filter((account) => account.type === filter);
  }, [accounts, filter]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Accounts"
        description="Where your household money lives."
        actions={<AddAccount />}
      />

      {isPending && (
        <div className="grid gap-3 sm:grid-cols-3">
          {summarySkeletons.map((key) => (
            <Skeleton key={key} className="h-24 rounded-xl" />
          ))}
        </div>
      )}

      {isError && (
        <ErrorState
          message="Accounts could not be loaded. Check that the API server is running."
          onRetry={() => refetch()}
        />
      )}

      {!isPending && !isError && accounts && (
        <>
          <AccountSummary accounts={accounts} />

          <div className="flex flex-wrap gap-1">
            {filters.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setFilter(option.value)}
                className={
                  filter === option.value
                    ? 'rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground'
                    : 'rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground'
                }
              >
                {option.label}
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <EmptyState
              variant="accounts"
              title={
                accounts.length === 0
                  ? 'No accounts yet'
                  : 'No accounts in this category'
              }
              description={
                accounts.length === 0
                  ? 'Add the checking, savings, or cash account your household uses.'
                  : 'Try another filter.'
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {visible.map((account) => (
                <AccountCard key={account.id} account={account} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
