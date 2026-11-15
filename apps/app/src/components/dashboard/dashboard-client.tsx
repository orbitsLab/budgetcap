'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@budgetcap/ui/components/dropdown-menu';
import {
  ArrowLeftRightIcon,
  CirclePlusIcon,
  MailIcon,
  TargetIcon,
  WalletIcon,
} from '@budgetcap/ui/icons';
import Link from 'next/link';
import { AccountsOverview } from '@/components/dashboard/accounts-overview';
import { BudgetProgress } from '@/components/dashboard/budget-progress';
import { CashFlowChart } from '@/components/dashboard/cash-flow-chart';
import { RecentTransactions } from '@/components/dashboard/recent-transactions';
import { SummaryCards } from '@/components/dashboard/summary-cards';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { useServerAccounts } from '@/hooks/use-server-accounts';
import {
  useServerBudget,
  useServerBudgetSummary,
} from '@/hooks/use-server-budget';

export function DashboardClient() {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const summary = useServerBudgetSummary(month, year);
  const budget = useServerBudget(month, year);
  const accounts = useServerAccounts();

  const monthLabel = now.toLocaleDateString('en-IN', {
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
              <DropdownMenuItem render={<Link href="/transfers" />}>
                <ArrowLeftRightIcon />
                Log transaction
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/accounts" />}>
                <WalletIcon />
                Add account
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/goals" />}>
                <TargetIcon />
                New goal
              </DropdownMenuItem>
              <DropdownMenuItem render={<Link href="/envelopes" />}>
                <MailIcon />
                Add envelope
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        }
      />

      {summary.isError && (
        <ErrorState
          message="The household summary could not be loaded."
          onRetry={() => summary.refetch()}
        />
      )}

      <SummaryCards summary={summary.data} isPending={summary.isPending} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <CashFlowChart />
        </div>
        <AccountsOverview
          accounts={accounts.data}
          isPending={accounts.isPending}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <BudgetProgress sets={budget.data} isPending={budget.isPending} />
        <RecentTransactions />
      </div>
    </div>
  );
}
