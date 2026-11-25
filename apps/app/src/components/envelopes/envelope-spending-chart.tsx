'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  XAxis,
  YAxis,
} from '@budgetcap/ui/chart';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@budgetcap/ui/components/chart';
import { useMemo } from 'react';
import type { ServerTransaction } from '@/hooks/use-server-transactions';
import { formatCompactCurrency, formatCurrency } from '@/lib/currency';
import { currentMonthKey, formatMonthKey, shiftMonthKey } from '@/lib/dates';

const chartConfig = {
  spent: { label: 'Spent', color: 'var(--color-primary)' },
} satisfies ChartConfig;

/** Expenses from one envelope in each of the last `count` months. */
function monthlySpending(
  envelopeId: string,
  transactions: ServerTransaction[],
  count: number,
) {
  const thisMonth = currentMonthKey();
  const months = Array.from({ length: count }, (_, index) => {
    const month = shiftMonthKey(thisMonth, index - count + 1);
    return {
      month,
      label: formatMonthKey(month, 'month'),
      name: formatMonthKey(month),
      spent: 0,
    };
  });
  const byMonth = new Map<string, (typeof months)[number]>(
    months.map((point) => [point.month, point]),
  );

  for (const transaction of transactions) {
    if (
      transaction.type !== 'EXPENSE' ||
      transaction.envelopeId !== envelopeId
    ) {
      continue;
    }
    const point = byMonth.get(transaction.date.slice(0, 7));
    if (point) point.spent += transaction.amountMinor;
  }
  return months;
}

/**
 * Bar chart of what was spent from an envelope each month, with the current
 * month picked out.
 */
export function EnvelopeSpendingChart({
  envelopeId,
  transactions,
  months,
}: {
  envelopeId: string;
  transactions: ServerTransaction[];
  months: number;
}) {
  const data = useMemo(
    () => monthlySpending(envelopeId, transactions, months),
    [envelopeId, transactions, months],
  );

  if (data.every((point) => point.spent === 0)) {
    return (
      <p className="flex h-56 items-center justify-center text-sm text-muted-foreground">
        Nothing spent from this envelope in the last {months} months.
      </p>
    );
  }

  const total = data.reduce((sum, point) => sum + point.spent, 0);

  return (
    <ChartContainer
      config={chartConfig}
      className="aspect-auto h-56 w-full min-w-0"
      role="img"
      aria-label={`${formatCurrency(total)} spent over the last ${months} months.`}
    >
      <BarChart data={data} margin={{ top: 8, right: 4, left: -12 }}>
        <CartesianGrid
          strokeDasharray="3 3"
          vertical={false}
          stroke="var(--color-border)"
        />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          fontSize={12}
          tickMargin={8}
          interval="preserveStartEnd"
          minTickGap={12}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          fontSize={12}
          width={64}
          tickFormatter={(value) => formatCompactCurrency(value)}
        />
        <ChartTooltip
          cursor={{ fill: 'var(--color-muted)', opacity: 0.5 }}
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) => payload?.[0]?.payload?.name ?? ''}
              formatter={(value) => (
                <div className="flex w-full items-center justify-between gap-4">
                  <span className="text-muted-foreground">Spent</span>
                  <span className="font-mono font-medium text-foreground tabular-nums">
                    {formatCurrency(Number(value))}
                  </span>
                </div>
              )}
            />
          }
        />
        <Bar
          dataKey="spent"
          fill="var(--color-primary)"
          radius={[4, 4, 0, 0]}
          maxBarSize={32}
        >
          {/* The current month in full colour, earlier months lighter. */}
          {data.map((point, index) => (
            <Cell
              key={point.month}
              fillOpacity={index === data.length - 1 ? 1 : 0.35}
            />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
