'use client';

import { Badge } from '@budgetcap/ui/components/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { RepeatIcon } from '@budgetcap/ui/icons';
import Link from 'next/link';
import { useMemo } from 'react';
import { ListSkeleton } from '@/components/list-skeleton';
import type { ServerTransaction } from '@/hooks/use-server-transactions';
import { formatCurrency } from '@/lib/currency';
import { formatPercent, percentOf } from '@/lib/percent';
import { formatTransactionDate, transactionTitle } from '@/lib/transactions';

const MS_PER_DAY = 86_400_000;

/**
 * The next date a monthly entry falls on, counting today, with the day
 * clamped to short months (day 31 runs on 30 Nov).
 */
function nextDueDate(dayOfMonth: number, today: Date): Date {
  const clamp = (year: number, month: number) =>
    new Date(
      year,
      month,
      Math.min(dayOfMonth, new Date(year, month + 1, 0).getDate()),
    );
  const thisMonth = clamp(today.getFullYear(), today.getMonth());
  return thisMonth >= today
    ? thisMonth
    : clamp(today.getFullYear(), today.getMonth() + 1);
}

/** `Due today`, `Due tomorrow`, `Due in 5 days` or `Next 2 Dec`. */
function dueLabel(days: number, date: Date): string {
  if (days === 0) return 'Due today';
  if (days === 1) return 'Due tomorrow';
  if (days <= 7) return `Due in ${days} days`;
  return `Next ${formatTransactionDate(date)}`;
}

/**
 * Recurring expenses ordered by when they next run, with their monthly
 * total and share of `monthlyIncomePaise`. Recurring income is summed below.
 */
export function RecurringCharges({
  transactions,
  monthlyIncomePaise,
  isPending,
}: {
  transactions: ServerTransaction[] | null | undefined;
  monthlyIncomePaise: number;
  isPending: boolean;
}) {
  const { charges, chargesTotal, incomeTotal } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const templates = (transactions ?? []).filter(
      (transaction) => transaction.isRecurring,
    );

    const items = templates
      .filter((transaction) => transaction.type === 'EXPENSE')
      .map((transaction) => {
        const due = nextDueDate(transaction.recurringDayOfMonth ?? 1, today);
        return {
          transaction,
          due,
          days: Math.round((due.getTime() - today.getTime()) / MS_PER_DAY),
        };
      })
      .sort((a, b) => a.days - b.days);

    const sum = (list: ServerTransaction[]) =>
      list.reduce((total, transaction) => total + transaction.amountInPaise, 0);

    return {
      charges: items,
      chargesTotal: sum(items.map((item) => item.transaction)),
      incomeTotal: sum(
        templates.filter((transaction) => transaction.type === 'INCOME'),
      ),
    };
  }, [transactions]);

  const share =
    monthlyIncomePaise > 0 ? percentOf(chargesTotal, monthlyIncomePaise) : null;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base font-medium">
          Recurring charges
        </CardTitle>
        {charges.length > 0 && (
          <CardDescription className="tabular-nums">
            {formatCurrency(chargesTotal)} a month across {charges.length}{' '}
            {charges.length === 1 ? 'charge' : 'charges'}
            {share !== null
              ? ` · ${formatPercent(share)} of this month's income`
              : ''}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        {isPending ? (
          <ListSkeleton rows={3} icon />
        ) : charges.length === 0 ? (
          <p className="flex h-48 items-center justify-center text-center text-sm text-muted-foreground">
            No recurring expenses yet. Turn on “Repeat every month” when you log
            or edit an expense, such as rent or a subscription.
          </p>
        ) : (
          <ul className="-mx-2 max-h-72 divide-y overflow-y-auto px-2">
            {charges.map(({ transaction, due, days }) => {
              const title = transactionTitle(transaction);
              return (
                <li key={transaction.id}>
                  <Link
                    href={`/transactions?q=${encodeURIComponent(title)}`}
                    className="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-2.5 text-sm hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <RepeatIcon
                        className="size-3.5 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span className="block truncate font-medium">
                          {title}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          Day {transaction.recurringDayOfMonth ?? '—'}
                          {transaction.envelope
                            ? ` · ${transaction.envelope.name}`
                            : ''}
                        </span>
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-0.5">
                      <span className="tabular-nums">
                        {formatCurrency(transaction.amountInPaise)}
                      </span>
                      {days <= 7 ? (
                        <Badge
                          variant="secondary"
                          className="h-4 bg-primary/10 px-1.5 text-[10px] text-accent-foreground"
                        >
                          {dueLabel(days, due)}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          {dueLabel(days, due)}
                        </span>
                      )}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {!isPending && incomeTotal > 0 && (
          <p className="mt-auto border-t pt-3 text-xs text-muted-foreground tabular-nums">
            Recurring income {formatCurrency(incomeTotal)} a month
            {chargesTotal > 0
              ? ` · ${formatCurrency(incomeTotal - chargesTotal)} left after charges`
              : ''}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
