'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { RepeatIcon } from '@budgetcap/ui/icons';
import type { ServerTransaction } from '@/hooks/use-server-transactions';
import { formatCurrency } from '@/lib/currency';

export function RecurringCharges({
  transactions,
  isPending,
}: {
  transactions: ServerTransaction[] | null | undefined;
  isPending: boolean;
}) {
  const recurring = (transactions ?? [])
    .filter(
      (transaction) => transaction.isRecurring && transaction.type !== 'INCOME',
    )
    .sort((a, b) => b.amountInPaise - a.amountInPaise);

  const monthlyTotal = recurring.reduce(
    (sum, transaction) => sum + transaction.amountInPaise,
    0,
  );

  return (
    <Card>
      <CardHeader className="flex flex-row items-baseline justify-between space-y-0">
        <CardTitle className="text-base font-medium">
          Recurring charges
        </CardTitle>
        {recurring.length > 0 && (
          <span className="text-xs tabular-nums text-muted-foreground">
            {formatCurrency(monthlyTotal)} / month
          </span>
        )}
      </CardHeader>
      <CardContent>
        {isPending ? (
          <Skeleton className="h-40 w-full" />
        ) : recurring.length === 0 ? (
          <p className="flex h-40 items-center justify-center text-sm text-muted-foreground">
            No recurring transactions marked yet.
          </p>
        ) : (
          <ul className="divide-y">
            {recurring.map((transaction) => (
              <li
                key={transaction.id}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <RepeatIcon className="size-3.5 shrink-0 text-muted-foreground" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {transaction.payee ?? 'Recurring transaction'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Day {transaction.recurringDayOfMonth ?? '—'}
                      {transaction.envelope
                        ? ` · ${transaction.envelope.name}`
                        : ''}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 tabular-nums">
                  {formatCurrency(transaction.amountInPaise)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
