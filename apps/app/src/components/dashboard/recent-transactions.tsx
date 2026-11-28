'use client';

import { Button } from '@budgetcap/ui/components/button';
import { Card, CardContent } from '@budgetcap/ui/components/card';
import {
  ArrowDownLeftIcon,
  ArrowLeftRightIcon,
  ArrowUpRightIcon,
  RepeatIcon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { OverviewCardHeader } from '@/components/dashboard/overview-card-header';
import { ErrorState } from '@/components/error-state';
import { ListSkeleton } from '@/components/list-skeleton';
import { openLogTransaction } from '@/components/log-transaction-dialog';
import {
  type ServerTransaction,
  useServerTransactions,
} from '@/hooks/use-server-transactions';
import {
  formatTransactionDate,
  isRecurringTransaction,
  signedAmount,
  transactionNotes,
  transactionRoute,
  transactionTitle,
  transactionTypeLabel,
} from '@/lib/transactions';

/** Icon and tile colour for each transaction type. */
const typeStyle = {
  INCOME: {
    icon: ArrowDownLeftIcon,
    className: 'bg-primary/10 text-accent-foreground ring-primary/15',
  },
  EXPENSE: {
    icon: ArrowUpRightIcon,
    className: 'bg-muted/70 text-muted-foreground ring-foreground/5',
  },
  TRANSFER: {
    icon: ArrowLeftRightIcon,
    className: 'bg-muted/70 text-muted-foreground ring-foreground/5',
  },
} as const;

/** The six latest transactions with type, where the money went and date. */
export function RecentTransactions() {
  const {
    data: transactions,
    isPending,
    isError,
    refetch,
  } = useServerTransactions({ limit: 6 });

  return (
    <Card>
      <OverviewCardHeader
        title="Recent transactions"
        description={
          transactions && transactions.length > 0
            ? 'Latest money in and out'
            : undefined
        }
        href="/app/transactions"
        linkLabel="View all"
      />
      <CardContent>
        {isError ? (
          <ErrorState
            message="Recent transactions could not be loaded."
            onRetry={() => refetch()}
          />
        ) : isPending ? (
          <ListSkeleton rows={6} icon />
        ) : transactions && transactions.length > 0 ? (
          <ul className="divide-y divide-border/60">
            {transactions.map((transaction) => (
              <TransactionRow key={transaction.id} transaction={transaction} />
            ))}
          </ul>
        ) : (
          <div className="py-8 text-center">
            <p className="text-sm text-muted-foreground">
              No transactions recorded yet.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="mt-3 text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
              onClick={() => openLogTransaction()}
            >
              Log a transaction
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** One transaction: type tile, title, envelope or route, date and amount. */
export function TransactionRow({
  transaction,
}: {
  transaction: ServerTransaction;
}) {
  const style = typeStyle[transaction.type];
  const TypeIcon = style.icon;
  const detail =
    transaction.type === 'TRANSFER'
      ? transactionRoute(transaction)
      : (transaction.envelope?.name ??
        transaction.account?.name ??
        transaction.creditCard?.name ??
        transactionNotes(transaction));

  return (
    <li className="flex items-center gap-3 py-2.5">
      <span
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-lg ring-1',
          style.className,
        )}
      >
        <TypeIcon className="size-3.5" aria-hidden="true" />
        <span className="sr-only">
          {transactionTypeLabel[transaction.type]}
        </span>
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-sm font-medium">
            {transactionTitle(transaction)}
          </span>
          {isRecurringTransaction(transaction) && (
            <RepeatIcon
              className="size-3 shrink-0 text-muted-foreground"
              aria-label="Recurring"
            />
          )}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {detail ? `${detail} · ` : ''}
          {formatTransactionDate(transaction.date)}
        </p>
      </div>
      <span
        className={cn(
          'shrink-0 text-sm font-medium tabular-nums',
          transaction.type === 'INCOME' && 'text-accent-foreground',
          transaction.type === 'EXPENSE' && 'text-destructive',
        )}
      >
        {signedAmount(transaction)}
      </span>
    </li>
  );
}
