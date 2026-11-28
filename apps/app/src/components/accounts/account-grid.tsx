'use client';

import { Badge } from '@budgetcap/ui/components/badge';
import { Card } from '@budgetcap/ui/components/card';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { cn } from '@budgetcap/ui/lib/utils';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BalanceSparkline } from '@/components/accounts/balance-sparkline';
import { ChangePill } from '@/components/accounts/change-pill';
import type { ServerAccount } from '@/hooks/use-server-accounts';
import { accountTypes } from '@/lib/account-types';
import type { AccountActivity, MonthBalance } from '@/lib/balances';
import { formatCurrency } from '@/lib/currency';
import { formatDaysAgo } from '@/lib/dates';

/**
 * One account: balance, this month's change, money in and out, a six-month
 * balance line and when it was last used. The card opens the account's
 * page, where it is edited, made default, made inactive or deleted.
 */
export function AccountCard({
  account,
  balances,
  activity,
}: {
  account: ServerAccount;
  balances: MonthBalance[];
  /** Undefined while transactions load. */
  activity: AccountActivity | undefined;
}) {
  const router = useRouter();
  const type =
    accountTypes.find((option) => option.value === account.type) ??
    accountTypes[0];
  const TypeIcon = type.icon;
  const href = `/app/accounts/${account.id}`;
  const negative = account.balanceMinor < 0;

  return (
    <Card className="relative gap-0 p-0 transition-[background-color,box-shadow] has-[a:hover]:bg-muted/20 has-[a:hover]:ring-foreground/20">
      <div className="flex items-center gap-3 px-5 pt-5">
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted/70 text-muted-foreground ring-1 ring-foreground/5"
          title={type.label}
        >
          <TypeIcon className="size-4" aria-hidden="true" />
          <span className="sr-only">{type.label}</span>
        </span>
        <h3 className="min-w-0 flex-1 truncate font-medium">
          {/* Stretched link: the whole card opens the account's page. */}
          <Link
            href={href}
            className="rounded-sm after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
          >
            {account.name}
          </Link>
        </h3>
        {!account.isActive && (
          <Badge variant="outline" className="shrink-0 text-muted-foreground">
            Inactive
          </Badge>
        )}
        {account.isDefault && (
          <Badge
            variant="secondary"
            className="shrink-0 bg-primary/10 text-accent-foreground"
          >
            Default
          </Badge>
        )}
      </div>

      <div className="space-y-2 px-5 pt-5">
        <p
          className={cn(
            'text-3xl font-semibold tabular-nums tracking-tight',
            negative && 'text-destructive',
          )}
        >
          {formatCurrency(account.balanceMinor)}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {activity ? (
            <ChangePill minor={activity.monthMinor - activity.monthOutMinor} />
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

      <BalanceSparkline
        balances={balances}
        negative={negative}
        className="relative z-10 cursor-pointer px-5 pt-5"
        onClick={() => router.push(href)}
      />

      <ActivityDetails activity={activity} />
    </Card>
  );
}

/** This month's money in and out, then when the account was last used. */
function ActivityDetails({
  activity,
}: {
  activity: AccountActivity | undefined;
}) {
  return (
    <>
      <dl className="mx-5 mt-5 grid grid-cols-2 border-y border-border/60 py-3 text-sm">
        <div className="space-y-0.5">
          <dt className="text-xs text-muted-foreground">In this month</dt>
          <dd className="font-medium tabular-nums">
            {activity ? formatCurrency(activity.monthMinor) : '—'}
          </dd>
        </div>
        <div className="space-y-0.5 border-l border-border/60 pl-4">
          <dt className="text-xs text-muted-foreground">Out this month</dt>
          <dd className="font-medium tabular-nums">
            {activity ? formatCurrency(activity.monthOutMinor) : '—'}
          </dd>
        </div>
      </dl>

      <p className="px-5 py-3.5 text-xs text-muted-foreground tabular-nums">
        {!activity
          ? '\u00a0'
          : activity.lastDate
            ? `Last used ${formatDaysAgo(activity.lastDate)} · ${activity.count} ${activity.count === 1 ? 'transaction' : 'transactions'}`
            : 'No transactions yet'}
      </p>
    </>
  );
}

/** Loading state shaped like an account card. */
export function AccountCardSkeleton() {
  return (
    <Card className="gap-0 p-0" aria-hidden="true">
      <div className="flex items-center gap-3 px-5 pt-5">
        <Skeleton className="size-9 shrink-0 rounded-lg" />
        <Skeleton className="h-4 w-32" />
      </div>
      <div className="space-y-2 px-5 pt-5">
        <Skeleton className="h-9 w-44" />
        <Skeleton className="h-6 w-36 rounded-full" />
      </div>
      <div className="space-y-1.5 px-5 pt-5">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-3 w-full" />
      </div>
      <div className="mx-5 mt-5 grid grid-cols-2 border-y border-border/60 py-3">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="space-y-1.5 border-l border-border/60 pl-4">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
      <div className="px-5 py-3.5">
        <Skeleton className="h-3 w-40" />
      </div>
    </Card>
  );
}
