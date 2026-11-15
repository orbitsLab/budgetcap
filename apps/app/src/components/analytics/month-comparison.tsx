'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { useMemo } from 'react';
import type { ReportsPayload } from '@/hooks/use-server-reports';
import { monthKey } from '@/lib/analytics';
import { formatCurrency } from '@/lib/currency';

export function MonthComparison({
  reports,
  month,
  year,
  isPending,
}: {
  reports: ReportsPayload | null | undefined;
  month: number;
  year: number;
  isPending: boolean;
}) {
  const rows = useMemo(() => {
    const previousDate = new Date(year, month - 2, 1);
    const currentKey = monthKey(year, month);
    const previousKey = monthKey(
      previousDate.getFullYear(),
      previousDate.getMonth() + 1,
    );

    const envelopeNames = new Map<string, string>();
    for (const set of reports?.envelopeSets ?? []) {
      for (const envelope of set.envelopes) {
        envelopeNames.set(envelope.id, envelope.name);
      }
    }

    const current = new Map<string, number>();
    const previous = new Map<string, number>();

    for (const transaction of reports?.transactions ?? []) {
      if (transaction.type !== 'EXPENSE') continue;
      const key = transaction.date.slice(0, 7);
      if (key !== currentKey && key !== previousKey) continue;

      const name = transaction.envelopeId
        ? (envelopeNames.get(transaction.envelopeId) ?? 'Unassigned')
        : 'Unassigned';
      const target = key === currentKey ? current : previous;
      target.set(name, (target.get(name) ?? 0) + transaction.amountInPaise);
    }

    return Array.from(
      new Set([...current.keys(), ...previous.keys()]),
      (name) => ({
        name,
        current: current.get(name) ?? 0,
        previous: previous.get(name) ?? 0,
      }),
    ).sort((a, b) => b.current + b.previous - (a.current + a.previous));
  }, [reports, month, year]);

  const previousLabel = new Date(year, month - 2, 1).toLocaleDateString(
    'en-IN',
    { month: 'short' },
  );
  const currentLabel = new Date(year, month - 1, 1).toLocaleDateString(
    'en-IN',
    { month: 'short' },
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-medium">
          Month over month
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <Skeleton className="h-56 w-full" />
        ) : rows.length === 0 ? (
          <p className="flex h-56 items-center justify-center text-sm text-muted-foreground">
            No spending in this or the previous month.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-2 text-left font-medium">Envelope</th>
                  <th className="py-2 text-right font-medium">
                    {previousLabel}
                  </th>
                  <th className="py-2 text-right font-medium">
                    {currentLabel}
                  </th>
                  <th className="py-2 text-right font-medium">Change</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const change = row.current - row.previous;
                  return (
                    <tr key={row.name} className="border-b last:border-0">
                      <td className="max-w-[180px] truncate py-2.5">
                        {row.name}
                      </td>
                      <td className="py-2.5 text-right tabular-nums text-muted-foreground">
                        {formatCurrency(row.previous)}
                      </td>
                      <td className="py-2.5 text-right tabular-nums">
                        {formatCurrency(row.current)}
                      </td>
                      <td
                        className={
                          change > 0
                            ? 'py-2.5 text-right tabular-nums text-destructive'
                            : change < 0
                              ? 'py-2.5 text-right tabular-nums text-accent-foreground'
                              : 'py-2.5 text-right tabular-nums text-muted-foreground'
                        }
                      >
                        {change > 0 ? '+' : ''}
                        {formatCurrency(change)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
