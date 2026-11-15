'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from '@budgetcap/ui/chart';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@budgetcap/ui/components/chart';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { useMemo } from 'react';
import { useServerReports } from '@/hooks/use-server-reports';
import { buildMonthlyCashFlow } from '@/lib/analytics';
import { formatCompactCurrency, formatCurrency } from '@/lib/currency';

const chartConfig = {
  income: { label: 'Income', color: 'var(--color-primary)' },
  spending: { label: 'Spending', color: 'var(--color-muted-foreground)' },
} satisfies ChartConfig;

/**
 * Monthly income and spending for the six months ending now.
 */
export function CashFlowChart() {
  const { data: reports, isPending } = useServerReports();

  const data = useMemo(
    () => buildMonthlyCashFlow(reports?.transactions ?? []),
    [reports],
  );

  const hasData = data.some((month) => month.income > 0 || month.spending > 0);

  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base font-medium">Cash flow</CardTitle>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-primary" />
            Income
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-muted-foreground/40" />
            Spending
          </span>
        </div>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <Skeleton className="h-[220px] w-full" />
        ) : hasData ? (
          <ChartContainer
            config={chartConfig}
            className="h-[220px] w-full min-w-0"
          >
            <BarChart data={data} margin={{ top: 4, right: 4, left: -12 }}>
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
                    formatter={(value, name) => (
                      <div className="flex w-full items-center justify-between gap-4">
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <span
                            className="size-2 rounded-[2px]"
                            style={{
                              backgroundColor:
                                name === 'Income'
                                  ? 'var(--color-primary)'
                                  : 'var(--color-muted-foreground)',
                              opacity: name === 'Income' ? 1 : 0.35,
                            }}
                          />
                          {name}
                        </span>
                        <span className="font-mono font-medium text-foreground tabular-nums">
                          {formatCurrency(Number(value))}
                        </span>
                      </div>
                    )}
                  />
                }
              />
              <Bar
                dataKey="income"
                name="Income"
                fill="var(--color-primary)"
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
              />
              <Bar
                dataKey="spending"
                name="Spending"
                fill="var(--color-muted-foreground)"
                fillOpacity={0.35}
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
              />
            </BarChart>
          </ChartContainer>
        ) : (
          <p className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">
            Log income and expenses to see cash flow.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
