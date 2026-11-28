'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from '@budgetcap/ui/chart';
import { Card, CardContent } from '@budgetcap/ui/components/card';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@budgetcap/ui/components/chart';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import { OverviewCardHeader } from '@/components/dashboard/overview-card-header';
import { useServerReports } from '@/hooks/use-server-reports';
import { buildMonthlyCashFlow } from '@/lib/analytics';
import { formatCompactCurrency, formatCurrency } from '@/lib/currency';

const chartConfig = {
  income: { label: 'Income', color: 'var(--color-primary)' },
  spending: { label: 'Spending', color: 'var(--color-muted-foreground)' },
} satisfies ChartConfig;

/**
 * Monthly income and spending for the six months ending now. Clicking a
 * month opens it in Analytics.
 */
export function CashFlowChart() {
  const router = useRouter();
  const { data: reports, isPending } = useServerReports();

  const data = useMemo(
    () => buildMonthlyCashFlow(reports?.transactions ?? []),
    [reports],
  );

  const hasData = data.some((month) => month.income > 0 || month.spending > 0);

  return (
    <Card className="h-full min-w-0">
      <OverviewCardHeader
        title="Cash flow"
        description={
          <>
            Pick a month to open it in{' '}
            <Link
              href="/app/analytics"
              className="text-accent-foreground underline-offset-4 hover:underline"
            >
              Analytics
            </Link>
            .
          </>
        }
      >
        <div className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-primary" />
            Income
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-[2px] bg-muted-foreground/40" />
            Spending
          </span>
        </div>
      </OverviewCardHeader>
      <CardContent className="flex flex-1 flex-col">
        {isPending ? (
          <Skeleton className="h-[220px] w-full" />
        ) : hasData ? (
          <ChartContainer
            config={chartConfig}
            className="aspect-auto min-h-[220px] w-full min-w-0 flex-1"
          >
            <BarChart
              data={data}
              margin={{ top: 4, right: 4, left: -12 }}
              className="cursor-pointer"
              onClick={(state) => {
                // The index is only set while a month is hovered or focused.
                if (state.activeTooltipIndex == null) return;
                const month = data[Number(state.activeTooltipIndex)];
                if (month) router.push(`/app/analytics?month=${month.key}`);
              }}
            >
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
          <p className="flex min-h-[220px] flex-1 items-center justify-center text-sm text-muted-foreground">
            Log income and expenses to see cash flow.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
