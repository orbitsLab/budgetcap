'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import Link from 'next/link';
import { useMemo } from 'react';
import { ListSkeleton } from '@/components/list-skeleton';
import type { ReportsPayload } from '@/hooks/use-server-reports';
import { formatCurrency } from '@/lib/currency';
import { formatMonthKey, type MonthKey } from '@/lib/dates';
import { formatPercent, percentOf } from '@/lib/percent';

/**
 * Where the month's expenses went by payee, largest first, with a bar for
 * each payee's share. Rows open that payee's expenses for the month.
 */
export function TopPayees({
  reports,
  month,
  isPending,
}: {
  reports: ReportsPayload | null | undefined;
  month: MonthKey;
  isPending: boolean;
}) {
  const payees = useMemo(() => {
    const totals = new Map<
      string,
      { name: string; total: number; count: number }
    >();
    for (const transaction of reports?.transactions ?? []) {
      if (
        transaction.type !== 'EXPENSE' ||
        !transaction.date.startsWith(month)
      ) {
        continue;
      }
      const name = transaction.payee?.trim() || 'No payee';
      const key = name.toLowerCase();
      const entry = totals.get(key) ?? { name, total: 0, count: 0 };
      entry.total += transaction.amountMinor;
      entry.count += 1;
      totals.set(key, entry);
    }
    return Array.from(totals.values()).sort((a, b) => b.total - a.total);
  }, [reports, month]);

  const largest = payees[0]?.total ?? 0;
  const total = payees.reduce((sum, payee) => sum + payee.total, 0);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="text-base font-medium">Top payees</CardTitle>
        <CardDescription className="tabular-nums">
          {payees.length > 0
            ? `${payees.length} ${payees.length === 1 ? 'payee' : 'payees'} in ${formatMonthKey(month)}`
            : formatMonthKey(month)}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        {isPending ? (
          <ListSkeleton rows={4} bar divided={false} />
        ) : payees.length === 0 ? (
          <p className="flex h-48 items-center justify-center text-sm text-muted-foreground">
            No expenses in {formatMonthKey(month)}.
          </p>
        ) : (
          <ul className="-mx-2 max-h-72 space-y-0.5 overflow-y-auto px-2">
            {payees.map((payee) => (
              <li key={payee.name}>
                <Link
                  href={`/app/transactions?type=EXPENSE&month=${month}&q=${encodeURIComponent(payee.name)}`}
                  className="-mx-2 block space-y-1.5 rounded-md px-2 py-2 text-sm hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50"
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="min-w-0 truncate font-medium">
                      {payee.name}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatCurrency(payee.total)}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full bg-primary"
                        style={{
                          width: `${largest > 0 ? (payee.total / largest) * 100 : 0}%`,
                        }}
                      />
                    </span>
                    <span className="w-36 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
                      {payee.count} {payee.count === 1 ? 'payment' : 'payments'}
                      {total > 0
                        ? ` · ${formatPercent(percentOf(payee.total, total))}`
                        : ''}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
