'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@budgetcap/ui/components/dropdown-menu';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import {
  ArrowLeftRightIcon,
  CirclePlusIcon,
  MailIcon,
  TargetIcon,
  WalletIcon,
} from '@budgetcap/ui/icons';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState } from 'react';
import { AccountsOverview } from '@/components/dashboard/accounts-overview';
import { BudgetProgress } from '@/components/dashboard/budget-progress';
import {
  type OverviewFocus,
  OverviewSummary,
} from '@/components/dashboard/overview-summary';
import { RecentTransactions } from '@/components/dashboard/recent-transactions';
import { ErrorState } from '@/components/error-state';
import { openLogTransaction } from '@/components/log-transaction-dialog';
import { PageHeader } from '@/components/page-header';
import { useServerAccounts } from '@/hooks/use-server-accounts';
import {
  useServerBudget,
  useServerBudgetSummary,
} from '@/hooks/use-server-budget';
import { getLocale } from '@/lib/currency';

// Recharts is heavy; load the chart after the rest of the overview.
const CashFlowChart = dynamic(
  () =>
    import('@/components/dashboard/cash-flow-chart').then(
      (module) => module.CashFlowChart,
    ),
  {
    ssr: false,
    loading: () => (
      <Skeleton className="h-full min-h-[334px] w-full rounded-xl" />
    ),
  },
);

export function DashboardClient() {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const summary = useServerBudgetSummary(month, year);
  const budget = useServerBudget(month, year);
  const accounts = useServerAccounts();
  const [focus, setFocus] = useState<OverviewFocus | null>(null);

  const monthLabel = now.toLocaleDateString(getLocale(), {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Overview"
        description={`Household budget for ${monthLabel}.`}
        actions={
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button />}>
              <CirclePlusIcon className="size-4" />
              Quick Create
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-52">
              <DropdownMenuItem onClick={() => openLogTransaction()}>
                <ArrowLeftRightIcon />
                Log transaction
                <DropdownMenuShortcut>N</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/app/accounts" />}>
                <WalletIcon />
                Add account
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/app/goals" />}>
                <TargetIcon />
                New goal
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/app/envelopes" />}>
                <MailIcon />
                Add envelope
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />

      {summary.isError || budget.isError ? (
        <ErrorState
          message="The household summary could not be loaded."
          onRetry={() => {
            summary.refetch();
            budget.refetch();
          }}
        />
      ) : (
        <OverviewSummary
          summary={summary.data}
          sets={budget.data}
          focus={focus}
          onFocus={(next) =>
            setFocus((current) => (current === next ? null : next))
          }
          onClearFocus={() => setFocus(null)}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <CashFlowChart />
        </div>
        <AccountsOverview
          accounts={accounts.data}
          isPending={accounts.isPending}
          isError={accounts.isError}
          onRetry={() => accounts.refetch()}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <BudgetProgress
          sets={budget.data}
          focus={focus}
          isPending={budget.isPending}
          isError={budget.isError}
          onRetry={() => budget.refetch()}
        />
        <RecentTransactions />
      </div>
    </div>
  );
}
