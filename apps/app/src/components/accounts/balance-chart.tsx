'use client';

import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from '@budgetcap/ui/chart';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@budgetcap/ui/components/chart';
import { useId, useMemo } from 'react';
import type { MonthBalance } from '@/lib/balances';
import { formatCompactCurrency, formatCurrency } from '@/lib/currency';
import { formatMonthKey } from '@/lib/dates';

/**
 * Month-end balances as an area chart with a tooltip per month. Drawn in red
 * when the account is below zero.
 */
export function BalanceChart({
  balances,
  negative = false,
}: {
  balances: MonthBalance[];
  negative?: boolean;
}) {
  const gradientId = useId();
  const color = negative ? 'var(--color-destructive)' : 'var(--color-primary)';
  const config = {
    balance: { label: 'Balance', color },
  } satisfies ChartConfig;

  const data = useMemo(
    () =>
      balances.map((point) => ({
        label: formatMonthKey(point.month, 'month'),
        month: formatMonthKey(point.month),
        balance: point.balance,
      })),
    [balances],
  );

  const first = balances[0];
  const last = balances[balances.length - 1];

  return (
    <ChartContainer
      config={config}
      className="aspect-auto h-56 w-full min-w-0"
      role="img"
      aria-label={
        first && last
          ? `Balance went from ${formatCurrency(first.balance)} at the end of ${formatMonthKey(first.month)} to ${formatCurrency(last.balance)} now.`
          : 'Balance history'
      }
    >
      <AreaChart data={data} margin={{ top: 8, right: 4, left: -12 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.22} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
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
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) =>
                `End of ${payload?.[0]?.payload?.month ?? ''}`
              }
              formatter={(value) => (
                <div className="flex w-full items-center justify-between gap-4">
                  <span className="text-muted-foreground">Balance</span>
                  <span className="font-mono font-medium text-foreground tabular-nums">
                    {formatCurrency(Number(value))}
                  </span>
                </div>
              )}
            />
          }
        />
        <Area
          dataKey="balance"
          type="monotone"
          stroke={color}
          strokeWidth={2}
          fill={`url(#${gradientId})`}
          activeDot={{ r: 4, strokeWidth: 2, stroke: 'var(--color-card)' }}
        />
      </AreaChart>
    </ChartContainer>
  );
}
