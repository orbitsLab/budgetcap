'use client';

import { Badge } from '@budgetcap/ui/components/badge';
import { Button } from '@budgetcap/ui/components/button';
import { Card } from '@budgetcap/ui/components/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@budgetcap/ui/components/dropdown-menu';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { toast } from '@budgetcap/ui/components/toast';
import {
  EllipsisIcon,
  PencilIcon,
  StarIcon,
  Trash2Icon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AccountDialog } from '@/components/accounts/add-account';
import { BalanceSparkline } from '@/components/accounts/balance-sparkline';
import { ChangePill } from '@/components/accounts/change-pill';
import { ConfirmDialog } from '@/components/confirm-dialog';
import {
  type ServerAccount,
  useDeleteServerAccount,
  useSetDefaultAccount,
} from '@/hooks/use-server-accounts';
import { accountTypes } from '@/lib/account-types';
import type { AccountActivity, MonthBalance } from '@/lib/balances';
import { formatCurrency } from '@/lib/currency';
import { formatDaysAgo } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';

/**
 * One account: balance, this month's change, money in and out, a six-month
 * balance line and when it was last used. The card opens the account's
 * transactions; the menu edits, sets default or deletes it.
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
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const setDefault = useSetDefaultAccount();
  const deleteAccount = useDeleteServerAccount();
  const type =
    accountTypes.find((option) => option.value === account.type) ??
    accountTypes[0];
  const TypeIcon = type.icon;
  const href = `/transactions?account=${account.id}`;
  const negative = account.balanceInPaise < 0;
  const hasTransactions = (activity?.count ?? 0) > 0;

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
          {/* Stretched link: the whole card opens the account's transactions. */}
          <Link
            href={href}
            className="rounded-sm after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
          >
            {account.name}
          </Link>
        </h3>
        <div className="relative z-10 flex shrink-0 items-center gap-1">
          {account.isDefault && (
            <Badge
              variant="secondary"
              className="bg-primary/10 text-accent-foreground"
            >
              Default
            </Badge>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted-foreground"
                  aria-label={`Actions for ${account.name}`}
                />
              }
            >
              <EllipsisIcon className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-52">
              <DropdownMenuItem onClick={() => setEditOpen(true)}>
                <PencilIcon />
                Edit
              </DropdownMenuItem>
              {!account.isDefault && (
                <DropdownMenuItem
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
                  <StarIcon />
                  Make default
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                disabled={hasTransactions}
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2Icon />
                Delete
                {hasTransactions && (
                  <span className="ml-auto text-xs text-muted-foreground">
                    Has transactions
                  </span>
                )}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="space-y-2 px-5 pt-5">
        <p
          className={cn(
            'text-3xl font-semibold tabular-nums tracking-tight',
            negative && 'text-destructive',
          )}
        >
          {formatCurrency(account.balanceInPaise)}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {activity ? (
            <ChangePill
              paise={activity.monthInPaise - activity.monthOutPaise}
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

      <BalanceSparkline
        balances={balances}
        negative={negative}
        className="relative z-10 cursor-pointer px-5 pt-5"
        onClick={() => router.push(href)}
      />

      <ActivityDetails activity={activity} />

      <AccountDialog
        account={account}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${account.name}?`}
        description="Accounts with transactions cannot be deleted. Delete or move those transactions first."
        confirmLabel="Delete account"
        isPending={deleteAccount.isPending}
        onConfirm={() =>
          deleteAccount.mutate(account.id, {
            onSuccess: () => {
              toast.add({ title: 'Account deleted' });
              setDeleteOpen(false);
            },
            onError: (error) =>
              toast.add({
                title: 'Could not delete the account',
                description: errorMessage(error),
              }),
          })
        }
      />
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
            {activity ? formatCurrency(activity.monthInPaise) : '—'}
          </dd>
        </div>
        <div className="space-y-0.5 border-l border-border/60 pl-4">
          <dt className="text-xs text-muted-foreground">Out this month</dt>
          <dd className="font-medium tabular-nums">
            {activity ? formatCurrency(activity.monthOutPaise) : '—'}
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
        <Skeleton className="ml-auto size-8 rounded-md" />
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
