'use client';

import { Cell, Pie, PieChart } from '@budgetcap/ui/chart';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { ChartContainer } from '@budgetcap/ui/components/chart';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { cn } from '@budgetcap/ui/lib/utils';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ListSkeleton } from '@/components/list-skeleton';
import type { ReportsPayload } from '@/hooks/use-server-reports';
import {
  envelopeLabel,
  envelopeNames,
  spendingByEnvelope,
} from '@/lib/analytics';
import { formatCurrency } from '@/lib/currency';
import { formatMonthKey, type MonthKey } from '@/lib/dates';
import { formatPercent, percentOf } from '@/lib/percent';

const COLORS = [
  'var(--color-chart-1)',
  'var(--color-chart-2)',
  'var(--color-chart-3)',
  'var(--color-chart-4)',
  'var(--color-chart-5)',
  'var(--color-muted-foreground)',
];

/**
 * Donut of one month's expenses by envelope, top five plus "Other".
 * Hovering a slice or legend row shows its amount in the middle of the
 * ring; clicking opens that envelope's transactions for the month.
 */
export function SpendingByEnvelope({
  reports,
  month,
  isPending,
}: {
  reports: ReportsPayload | null | undefined;
  month: MonthKey;
  isPending: boolean;
}) {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const data = useMemo(() => {
    const names = envelopeNames(reports);
    const sorted = Array.from(
      spendingByEnvelope(reports?.transactions ?? [], month),
      ([id, value]) => ({ id, name: envelopeLabel(names, id), value }),
    ).sort((a, b) => b.value - a.value);

    if (sorted.length <= 6) return sorted;

    const top = sorted.slice(0, 5);
    const other = sorted.slice(5).reduce((sum, item) => sum + item.value, 0);
    return [...top, { id: null, name: 'Other', value: other }];
  }, [reports, month]);

  const hrefFor = (id: string | null) =>
    id ? `/app/transactions?type=EXPENSE&envelope=${id}&month=${month}` : null;

  const total = data.reduce((sum, item) => sum + item.value, 0);
  const active = activeIndex === null ? null : (data[activeIndex] ?? null);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-medium">
          Spending by envelope
        </CardTitle>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <div className="space-y-4" aria-hidden="true">
            <div className="flex h-[200px] items-center justify-center">
              <Skeleton className="size-[168px] rounded-full [mask-image:radial-gradient(circle,transparent_55px,black_56px)]" />
            </div>
            <ListSkeleton rows={5} detail={false} divided={false} />
          </div>
        ) : data.length === 0 ? (
          <p className="flex h-64 items-center justify-center text-sm text-muted-foreground">
            No expenses recorded in {formatMonthKey(month)}.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="relative">
              <ChartContainer
                config={{ spending: { label: 'Spending' } }}
                className="mx-auto h-[200px] w-full"
              >
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={56}
                    outerRadius={84}
                    paddingAngle={2}
                    strokeWidth={0}
                    onMouseEnter={(_, index) => setActiveIndex(index)}
                    onMouseLeave={() => setActiveIndex(null)}
                    onClick={(_, index) => {
                      const href = hrefFor(data[index]?.id ?? null);
                      if (href) router.push(href);
                    }}
                  >
                    {data.map((item, index) => (
                      <Cell
                        key={item.name}
                        fill={COLORS[index % COLORS.length]}
                        className={cn(
                          'transition-opacity',
                          item.id && 'cursor-pointer',
                          active && active !== item && 'opacity-40',
                        )}
                      />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              {/* The hovered slice, or the total, in the middle of the ring. */}
              <div
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
                aria-live="polite"
              >
                <span className="max-w-24 truncate text-xs text-muted-foreground">
                  {active ? active.name : 'Total'}
                </span>
                <span className="text-sm font-semibold tabular-nums">
                  {formatCurrency(active ? active.value : total)}
                </span>
                {active && total > 0 && (
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {formatPercent(percentOf(active.value, total))}
                  </span>
                )}
              </div>
            </div>

            <ul className="space-y-1">
              {data.map((item, index) => {
                const href = hrefFor(item.id);
                const content = (
                  <>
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
                        ? ` · ${formatPercent(percentOf(item.value, total))}`
                        : ''}
                    </span>
                  </>
                );
                return (
                  <li
                    key={item.name}
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseLeave={() => setActiveIndex(null)}
                  >
                    {href ? (
                      <Link
                        href={href}
                        className="-mx-2 flex items-center justify-between gap-3 rounded-md px-2 py-0.5 text-sm hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        {content}
                      </Link>
                    ) : (
                      <div className="flex items-center justify-between gap-3 py-0.5 text-sm">
                        {content}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
