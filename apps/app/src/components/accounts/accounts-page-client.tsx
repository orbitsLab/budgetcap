'use client';

import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { cn } from '@budgetcap/ui/lib/utils';
import { useMemo, useState } from 'react';
import {
  AccountCard,
  AccountCardSkeleton,
} from '@/components/accounts/account-grid';
import { AccountSummary } from '@/components/accounts/account-summary';
import { AddAccount } from '@/components/accounts/add-account';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { InactiveSection } from '@/components/inactive-section';
import { PageHeader } from '@/components/page-header';
import { SummaryCardSkeleton } from '@/components/summary-card';
import {
  type ServerAccount,
  useServerAccounts,
} from '@/hooks/use-server-accounts';
import { useServerTransactions } from '@/hooks/use-server-transactions';
import { accountTypes } from '@/lib/account-types';
import {
  type AccountActivity,
  accountActivity,
  type MonthBalance,
  monthEndBalances,
} from '@/lib/balances';

type Filter = 'ALL' | ServerAccount['type'];

const filters: { value: Filter; label: string }[] = [
  { value: 'ALL', label: 'All' },
  ...accountTypes,
];

const cardSkeletons = ['card-1', 'card-2', 'card-3'];
const filterSkeletons = ['all', 'checking', 'savings', 'cash'];

export function AccountsPageClient() {
  const [filter, setFilter] = useState<Filter>('ALL');
  const { data: accounts, isPending, isError, refetch } = useServerAccounts();
  const transactionsQuery = useServerTransactions();

  // Balance history and this month's activity per account.
  const details = useMemo(() => {
    const transactions = transactionsQuery.data;
    return new Map(
      (accounts ?? []).map((account) => [
        account.id,
        {
          balances: monthEndBalances(account, transactions ?? []),
          activity: transactions
            ? accountActivity(account, transactions)
            : undefined,
        },
      ]),
    );
  }, [accounts, transactionsQuery.data]);

  const monthChangeMinor = transactionsQuery.data
    ? Array.from(details.values()).reduce(
        (sum, { activity }) =>
          sum + (activity ? activity.monthMinor - activity.monthOutMinor : 0),
        0,
      )
    : undefined;

  const visible = useMemo(() => {
    if (!accounts) return [];
    return filter === 'ALL'
      ? accounts
      : accounts.filter((account) => account.type === filter);
  }, [accounts, filter]);
  const active = visible.filter((account) => account.isActive);
  const inactive = visible.filter((account) => !account.isActive);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Accounts"
        description="Where your household money lives."
        actions={<AddAccount />}
      />

      {isPending && (
        <>
          <SummaryCardSkeleton stats={0} legend={3} />
          <div className="flex gap-1">
            {filterSkeletons.map((key) => (
              <Skeleton key={key} className="h-8 w-20 rounded-md" />
            ))}
          </div>
          <div className="@container">
            <div className="grid grid-cols-1 gap-4 @md:grid-cols-2 @3xl:grid-cols-3 @7xl:grid-cols-4">
              {cardSkeletons.map((key) => (
                <AccountCardSkeleton key={key} />
              ))}
            </div>
          </div>
        </>
      )}

      {isError && (
        <ErrorState
          message="Accounts could not be loaded."
          onRetry={() => refetch()}
        />
      )}

      {!isPending && !isError && accounts && (
        <>
          {accounts.length > 0 && (
            <AccountSummary
              accounts={accounts}
              monthChangeMinor={monthChangeMinor}
              selectedType={filter === 'ALL' ? null : filter}
              onSelectType={(type) =>
                setFilter((current) => (current === type ? 'ALL' : type))
              }
              onClearType={() => setFilter('ALL')}
            />
          )}

          <fieldset className="flex flex-wrap gap-1">
            <legend className="sr-only">Filter accounts by type</legend>
            {filters.map((option) => {
              const count =
                option.value === 'ALL'
                  ? accounts.length
                  : accounts.filter((account) => account.type === option.value)
                      .length;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={filter === option.value}
                  onClick={() => setFilter(option.value)}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                    filter === option.value
                      ? 'bg-accent text-accent-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  {option.label}
                  <span className="ml-1.5 text-xs tabular-nums opacity-60">
                    {count}
                  </span>
                </button>
              );
            })}
          </fieldset>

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
            active.length > 0 && (
              <AccountGrid accounts={active} details={details} />
            )
          )}

          {inactive.length > 0 && (
            <InactiveSection
              count={inactive.length}
              description="Not offered when you log or move money. Their balances still count in your totals."
            >
              <AccountGrid accounts={inactive} details={details} />
            </InactiveSection>
          )}
        </>
      )}
    </div>
  );
}

/** Account cards in a grid that fits the space it has, like the card tiles. */
function AccountGrid({
  accounts,
  details,
}: {
  accounts: ServerAccount[];
  details: Map<
    string,
    { balances: MonthBalance[]; activity: AccountActivity | undefined }
  >;
}) {
  return (
    <div className="@container">
      <div className="grid grid-cols-1 gap-4 @md:grid-cols-2 @3xl:grid-cols-3 @7xl:grid-cols-4">
        {accounts.map((account) => (
          <AccountCard
            key={account.id}
            account={account}
            balances={details.get(account.id)?.balances ?? []}
            activity={details.get(account.id)?.activity}
          />
        ))}
      </div>
    </div>
  );
}
