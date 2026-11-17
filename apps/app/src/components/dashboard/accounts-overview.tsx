import { Button } from '@budgetcap/ui/components/button';
import { Card, CardContent } from '@budgetcap/ui/components/card';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { cn } from '@budgetcap/ui/lib/utils';
import Link from 'next/link';
import { OverviewCardHeader } from '@/components/dashboard/overview-card-header';
import { ErrorState } from '@/components/error-state';
import { ListSkeleton } from '@/components/list-skeleton';
import type { ServerAccount } from '@/hooks/use-server-accounts';
import { accountTypes } from '@/lib/account-types';
import { formatCurrency } from '@/lib/currency';
import { formatPercent, percentOf } from '@/lib/percent';

/** How many accounts the panel lists before pointing to the Accounts page. */
const SHOWN = 4;

/**
 * Total balance and the largest accounts, each with its type, balance and
 * share of the total. A row opens that account's transactions.
 */
export function AccountsOverview({
  accounts,
  isPending,
  isError,
  onRetry,
}: {
  accounts: ServerAccount[] | null | undefined;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
}) {
  const list = accounts ?? [];
  const total = list.reduce((sum, account) => sum + account.balanceInPaise, 0);
  const shown = list
    .toSorted((a, b) => b.balanceInPaise - a.balanceInPaise)
    .slice(0, SHOWN);
  const hidden = list.length - shown.length;

  return (
    <Card>
      <OverviewCardHeader
        title="Accounts"
        description={
          list.length > 0
            ? `${list.length} ${list.length === 1 ? 'account' : 'accounts'}`
            : undefined
        }
        href="/accounts"
        linkLabel={hidden > 0 ? `${hidden} more` : 'View all'}
      />
      <CardContent className="space-y-4">
        {isError ? (
          <ErrorState
            message="Accounts could not be loaded."
            onRetry={onRetry}
          />
        ) : isPending ? (
          <div aria-hidden="true" className="space-y-4">
            <div className="space-y-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-7 w-44" />
            </div>
            <ListSkeleton rows={4} icon className="border-t border-border/60" />
          </div>
        ) : list.length > 0 ? (
          <>
            <div>
              <p className="text-xs text-muted-foreground">Total balance</p>
              <p
                className={cn(
                  'text-2xl font-semibold tabular-nums tracking-tight',
                  total < 0 && 'text-destructive',
                )}
              >
                {formatCurrency(total)}
              </p>
            </div>
            <ul className="divide-y divide-border/60 border-t border-border/60">
              {shown.map((account) => (
                <AccountRow key={account.id} account={account} total={total} />
              ))}
            </ul>
          </>
        ) : (
          <div className="py-6 text-center">
            <p className="text-sm text-muted-foreground">No accounts yet</p>
            <Button
              size="sm"
              variant="outline"
              className="mt-3 text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
              nativeButton={false}
              render={<Link href="/accounts" />}
            >
              Add account
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** One account: type icon, name, balance and its share of the total. */
function AccountRow({
  account,
  total,
}: {
  account: ServerAccount;
  total: number;
}) {
  const type =
    accountTypes.find((option) => option.value === account.type) ??
    accountTypes[0];
  const TypeIcon = type.icon;
  const share = percentOf(Math.max(account.balanceInPaise, 0), total);

  return (
    <li>
      <Link
        href={`/transactions?account=${account.id}`}
        className="-mx-2 flex items-center gap-3 rounded-md px-2 py-2.5 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted/70 text-muted-foreground ring-1 ring-foreground/5">
          <TypeIcon className="size-3.5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">
            {account.name}
          </span>
          <span className="block text-xs text-muted-foreground">
            {type.label}
          </span>
        </span>
        <span className="shrink-0 space-y-1 text-right">
          <span
            className={cn(
              'block text-sm tabular-nums',
              account.balanceInPaise < 0 && 'text-destructive',
            )}
          >
            {formatCurrency(account.balanceInPaise)}
          </span>
          <span
            className="ml-auto block h-1 w-16 overflow-hidden rounded-full bg-muted"
            title={`${formatPercent(share)} of total balance`}
            aria-hidden="true"
          >
            <span
              className="block h-full rounded-full bg-primary/60"
              style={{ width: `${share}%` }}
            />
          </span>
        </span>
      </Link>
    </li>
  );
}
