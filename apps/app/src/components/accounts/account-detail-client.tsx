'use client';

import { Badge } from '@budgetcap/ui/components/badge';
import { Button, buttonVariants } from '@budgetcap/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { toast } from '@budgetcap/ui/components/toast';
import { ArrowLeftIcon, PlusIcon, StarIcon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { AccountForm } from '@/components/accounts/add-account';
import { BalanceChart } from '@/components/accounts/balance-chart';
import { ChangePill } from '@/components/accounts/change-pill';
import {
  DangerZone,
  DangerZoneRow,
  DeleteDialog,
} from '@/components/danger-zone';
import { OverviewCardHeader } from '@/components/dashboard/overview-card-header';
import { TransactionRow } from '@/components/dashboard/recent-transactions';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { ListSkeleton } from '@/components/list-skeleton';
import { openLogTransaction } from '@/components/log-transaction-dialog';
import { PageHeader } from '@/components/page-header';
import {
  type ServerAccount,
  useDeleteServerAccount,
  useServerAccounts,
  useSetDefaultAccount,
  useUpdateServerAccount,
} from '@/hooks/use-server-accounts';
import {
  type ServerTransaction,
  useServerTransactions,
} from '@/hooks/use-server-transactions';
import { accountTypes } from '@/lib/account-types';
import {
  type AccountActivity,
  accountActivity,
  monthEndBalances,
} from '@/lib/balances';
import { formatCurrency } from '@/lib/currency';
import { formatDaysAgo } from '@/lib/dates';
import { accountDeleteEffects, transactionCount } from '@/lib/delete-effects';
import { errorMessage } from '@/lib/errors';

/** Latest transactions listed on an account's page. */
const ACTIVITY_ROWS = 8;
/** Months of balance history in the chart. */
const HISTORY_MONTHS = 12;

/**
 * One account's page: its balance and history, this month's money in and
 * out, its details form, latest activity and delete.
 */
export function AccountDetailClient({ id }: { id: string }) {
  const { data: accounts, isPending, isError, refetch } = useServerAccounts();
  const transactionsQuery = useServerTransactions();
  const account = accounts?.find((item) => item.id === id);

  const transactions = useMemo(
    () =>
      (transactionsQuery.data ?? []).filter(
        (transaction) =>
          transaction.accountId === id || transaction.toAccountId === id,
      ),
    [transactionsQuery.data, id],
  );

  if (isPending) return <DetailSkeleton />;

  if (isError) {
    return (
      <ErrorState
        message="This account could not be loaded."
        onRetry={() => refetch()}
      />
    );
  }

  if (!account) {
    return (
      <div className="flex flex-col items-center">
        <EmptyState
          variant="accounts"
          title="Account not found"
          description="It may have been deleted."
        />
        <Link
          href="/app/accounts"
          className={buttonVariants({ variant: 'outline' })}
        >
          <ArrowLeftIcon className="size-4" />
          All accounts
        </Link>
      </div>
    );
  }

  return (
    <AccountDetail
      account={account}
      transactions={transactions}
      transactionsPending={transactionsQuery.isPending}
    />
  );
}

function AccountDetail({
  account,
  transactions,
  transactionsPending,
}: {
  account: ServerAccount;
  /** Transactions that touch this account, newest first. */
  transactions: ServerTransaction[];
  transactionsPending: boolean;
}) {
  const type =
    accountTypes.find((option) => option.value === account.type) ??
    accountTypes[0];

  const balances = useMemo(
    () => monthEndBalances(account, transactions, HISTORY_MONTHS),
    [account, transactions],
  );
  const activity = useMemo(
    () =>
      transactionsPending ? undefined : accountActivity(account, transactions),
    [account, transactions, transactionsPending],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={account.name}
        description={`${type.label} account${account.isActive ? '' : ' · Inactive'}`}
        actions={
          account.isActive && (
            <Button
              onClick={() => openLogTransaction({ accountId: account.id })}
            >
              <PlusIcon className="size-4" />
              Log transaction
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <BalancePanel
          account={account}
          balances={balances}
          activity={activity}
          className="lg:col-span-2"
        />
        <MonthPanel account={account} activity={activity} />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium">
              Account details
            </CardTitle>
            <CardDescription>
              Changing the opening balance updates the current balance too.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AccountForm
              key={[
                account.name,
                account.type,
                account.openingBalanceMinor,
              ].join('|')}
              account={account}
              inline
            />
          </CardContent>
        </Card>

        <Card>
          <OverviewCardHeader
            title="Activity"
            description="Income, spending and transfers on this account"
            href={`/app/transactions?account=${account.id}`}
            linkLabel="View all"
          />
          <CardContent>
            {transactionsPending ? (
              <ListSkeleton rows={6} icon />
            ) : transactions.length > 0 ? (
              <ul className="divide-y divide-border/60">
                {transactions.slice(0, ACTIVITY_ROWS).map((transaction) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                  />
                ))}
              </ul>
            ) : (
              <div className="py-8 text-center">
                <p className="text-sm text-muted-foreground">
                  No transactions on this account yet.
                </p>
                {account.isActive && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-3 text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
                    onClick={() =>
                      openLogTransaction({ accountId: account.id })
                    }
                  >
                    Log a transaction
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AccountDangerZone
        account={account}
        icon={<type.icon />}
        transactions={transactions}
        transactionsPending={transactionsPending}
      />
    </div>
  );
}

/** Current balance, this month's change and the balance over the past year. */
function BalancePanel({
  account,
  balances,
  activity,
  className,
}: {
  account: ServerAccount;
  balances: ReturnType<typeof monthEndBalances>;
  /** Undefined while transactions load. */
  activity: AccountActivity | undefined;
  className?: string;
}) {
  const negative = account.balanceMinor < 0;

  return (
    <Card className={cn('h-full', className)}>
      <CardContent className="flex h-full flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
          <div>
            <p className="text-xs text-muted-foreground">Balance</p>
            <p
              className={cn(
                'text-3xl font-semibold tabular-nums tracking-tight sm:text-4xl',
                negative && 'text-destructive',
              )}
            >
              {formatCurrency(account.balanceMinor)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {activity ? (
              <ChangePill
                minor={activity.monthMinor - activity.monthOutMinor}
              />
            ) : (
              <Skeleton className="h-6 w-36 rounded-full" />
            )}
            {negative && (
              <Badge variant="destructive" className="h-6 rounded-full">
                Below zero
              </Badge>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Month-end balance, last {HISTORY_MONTHS} months
          </p>
          {activity ? (
            <BalanceChart balances={balances} negative={negative} />
          ) : (
            <Skeleton className="h-56 w-full" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/** Money in and out this month, last use, and the make-default action. */
function MonthPanel({
  account,
  activity,
}: {
  account: ServerAccount;
  /** Undefined while transactions load. */
  activity: AccountActivity | undefined;
}) {
  return (
    <Card className="h-full">
      <CardContent className="flex h-full flex-col gap-5">
        <p className="text-sm font-medium">This month</p>

        <dl className="grid grid-cols-2 border-y border-border/60 py-3 text-sm lg:grid-cols-1 lg:gap-3 xl:grid-cols-2 xl:gap-0">
          <div className="space-y-0.5">
            <dt className="text-xs text-muted-foreground">Money in</dt>
            <dd className="text-lg font-medium tabular-nums">
              {activity ? formatCurrency(activity.monthMinor) : '—'}
            </dd>
          </div>
          <div className="space-y-0.5 border-l border-border/60 pl-4 lg:border-l-0 lg:pl-0 xl:border-l xl:pl-4">
            <dt className="text-xs text-muted-foreground">Money out</dt>
            <dd className="text-lg font-medium tabular-nums">
              {activity ? formatCurrency(activity.monthOutMinor) : '—'}
            </dd>
          </div>
        </dl>

        <dl className="space-y-3 text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-muted-foreground">Last used</dt>
            <dd className="tabular-nums">
              {!activity
                ? '—'
                : activity.lastDate
                  ? formatDaysAgo(activity.lastDate)
                  : 'Never'}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-muted-foreground">Transactions</dt>
            <dd className="tabular-nums">{activity ? activity.count : '—'}</dd>
          </div>
        </dl>

        <div className="mt-auto">
          <DefaultAction account={account} />
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Says the account is the default, or offers to make it the default. Inactive
 * accounts cannot be the default.
 */
function DefaultAction({ account }: { account: ServerAccount }) {
  const setDefault = useSetDefaultAccount();
  if (!account.isActive) {
    return (
      <p className="text-sm text-muted-foreground text-pretty">
        Inactive, so it isn’t offered for new transactions.
      </p>
    );
  }
  return account.isDefault ? (
    <p className="flex items-center gap-2 text-sm text-muted-foreground text-pretty">
      <StarIcon
        className="size-4 shrink-0 fill-primary text-primary"
        aria-hidden="true"
      />
      New transactions use this account unless you pick another.
    </p>
  ) : (
    <Button
      variant="outline"
      className="w-full"
      disabled={setDefault.isPending}
      onClick={() =>
        setDefault.mutate(account.id, {
          onSuccess: () =>
            toast.add({
              title: `${account.name} is now the default account`,
            }),
          onError: (error) =>
            toast.add({
              title: 'Could not change the default account',
              description: errorMessage(error),
            }),
        })
      }
    >
      <StarIcon className="size-4" />
      Make default
    </Button>
  );
}

/**
 * Make the account inactive or active again, and delete it. Deleting an
 * account with transactions deletes those too, after three confirmations.
 */
function AccountDangerZone({
  account,
  icon,
  transactions,
  transactionsPending,
}: {
  account: ServerAccount;
  icon: React.ReactNode;
  transactions: ServerTransaction[];
  transactionsPending: boolean;
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const updateAccount = useUpdateServerAccount();
  const deleteAccount = useDeleteServerAccount();
  const router = useRouter();
  const count = transactions.length;

  function setActive(isActive: boolean) {
    updateAccount.mutate(
      { id: account.id, isActive },
      {
        onSuccess: () =>
          toast.add({
            title: `${account.name} is now ${isActive ? 'active' : 'inactive'}`,
          }),
        onError: (error) =>
          toast.add({
            title: 'Could not update the account',
            description: errorMessage(error),
          }),
      },
    );
  }

  return (
    <DangerZone>
      {account.isActive ? (
        <DangerZoneRow
          title="Make this account inactive"
          description={
            account.isDefault
              ? 'This is your default account. Make another account the default first.'
              : 'It won’t be offered when you log or move money. Its balance and history stay.'
          }
          actionLabel="Make inactive"
          disabled={account.isDefault || updateAccount.isPending}
          onAction={() => setActive(false)}
        />
      ) : (
        <DangerZoneRow
          title="Make this account active"
          description="It is offered again when you log or move money."
          actionLabel="Make active"
          disabled={updateAccount.isPending}
          onAction={() => setActive(true)}
        />
      )}
      <DangerZoneRow
        title="Delete this account"
        description={
          count > 0
            ? `Its ${transactionCount(count)} are deleted with it. There is no going back.`
            : 'Once you delete an account, there is no going back.'
        }
        actionLabel="Delete account"
        disabled={transactionsPending}
        onAction={() => setDeleteOpen(true)}
      />
      <DeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        noun="account"
        name={account.name}
        icon={icon}
        stats={`${formatCurrency(account.balanceMinor)} · ${transactionCount(count)}`}
        transactionCount={count}
        effects={accountDeleteEffects(account.name, account.id, transactions)}
        isPending={deleteAccount.isPending}
        onConfirm={(withTransactions) =>
          deleteAccount.mutate(
            { id: account.id, withTransactions },
            {
              onSuccess: () => {
                toast.add({ title: `${account.name} deleted` });
                router.push('/app/accounts');
              },
              onError: (error) =>
                toast.add({
                  title: 'Could not delete the account',
                  description: errorMessage(error),
                }),
            },
          )
        }
      />
    </DangerZone>
  );
}

/** Loading state shaped like an account's page. */
function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="space-y-5">
            <div className="flex items-end justify-between">
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-14" />
                <Skeleton className="h-10 w-56" />
              </div>
              <Skeleton className="h-6 w-36 rounded-full" />
            </div>
            <Skeleton className="h-56 w-full" />
          </CardContent>
        </Card>
        <Skeleton className="h-80 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    </div>
  );
}
