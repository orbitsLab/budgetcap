'use client';

import { Cell, Pie, PieChart, Tooltip } from '@budgetcap/ui/chart';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { ChartContainer } from '@budgetcap/ui/components/chart';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { useMemo } from 'react';
import type { ReportsPayload } from '@/hooks/use-server-reports';
import { monthKey } from '@/lib/analytics';
import { formatCurrency } from '@/lib/currency';

const COLORS = [
  'var(--color-chart-1)',
  'var(--color-chart-2)',
  'var(--color-chart-3)',
  'var(--color-chart-4)',
  'var(--color-chart-5)',
  'var(--color-muted-foreground)',
];

export function SpendingByEnvelope({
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
  const data = useMemo(() => {
    const key = monthKey(year, month);
    const envelopeNames = new Map<string, string>();
    for (const set of reports?.envelopeSets ?? []) {
      for (const envelope of set.envelopes) {
        envelopeNames.set(envelope.id, envelope.name);
      }
    }

    const totals = new Map<string, number>();
    for (const transaction of reports?.transactions ?? []) {
      if (
        transaction.type !== 'EXPENSE' ||
        transaction.date.slice(0, 7) !== key
      ) {
        continue;
      }
      const name = transaction.envelopeId
        ? (envelopeNames.get(transaction.envelopeId) ?? 'Unassigned')
        : 'Unassigned';
      totals.set(name, (totals.get(name) ?? 0) + transaction.amountInPaise);
    }

    const sorted = Array.from(totals, ([name, value]) => ({
      name,
      value,
    })).sort((a, b) => b.value - a.value);

    if (sorted.length <= 6) return sorted;

    const top = sorted.slice(0, 5);
    const other = sorted.slice(5).reduce((sum, item) => sum + item.value, 0);
    return [...top, { name: 'Other', value: other }];
  }, [reports, month, year]);

  const total = data.reduce((sum, item) => sum + item.value, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-medium">
          Spending by envelope
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <Skeleton className="h-64 w-full" />
        ) : data.length === 0 ? (
          <p className="flex h-64 items-center justify-center text-sm text-muted-foreground">
            No expenses recorded this month.
          </p>
        ) : (
          <div className="space-y-4">
            <ChartContainer
              config={{ spending: { label: 'Spending' } }}
              className="mx-auto h-[200px] w-full"
            >
              <PieChart>
                <Tooltip
                  formatter={(value) => formatCurrency(Number(value))}
                  contentStyle={{
                    backgroundColor: 'var(--popover)',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                    fontSize: 12,
                    color: 'var(--popover-foreground)',
                  }}
                />
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={84}
                  paddingAngle={2}
                  strokeWidth={0}
                >
                  {data.map((item, index) => (
                    <Cell
                      key={item.name}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>

            <ul className="space-y-2">
              {data.map((item, index) => (
                <li
                  key={item.name}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: COLORS[index % COLORS.length],
                      }}
                    />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {formatCurrency(item.value)}
                    {total > 0
                      ? ` · ${Math.round((item.value / total) * 100)}%`
                      : ''}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
