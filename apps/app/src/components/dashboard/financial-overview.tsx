'use client';

import {
  Area,
  AreaChart,
  CartesianGrid,
  type DotProps,
  XAxis,
  YAxis,
} from '@budgetcap/ui/chart';
import { Button } from '@budgetcap/ui/components/button';
import { Calendar } from '@budgetcap/ui/components/calendar';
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
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@budgetcap/ui/components/popover';
import { format } from '@budgetcap/ui/date-format';
import type { DateRange } from '@budgetcap/ui/date-react';
import { CalendarIcon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { useMemo, useState } from 'react';
import { useServerBudget } from '@/hooks/use-server-budget';
import { useServerTransactions } from '@/hooks/use-server-transactions';
import { isDemoMode } from '@/lib/auth-client';
import { financialOverview } from '@/lib/seed';

function SquareDot({
  cx,
  cy,
  fill,
  opacity = 1,
  size = 6,
}: DotProps & { size?: number; opacity?: number }) {
  if (cx == null || cy == null) return null;
  return (
    <rect
      x={cx - size / 2}
      y={cy - size / 2}
      width={size}
      height={size}
      fill={fill}
      fillOpacity={opacity}
      rx={1}
    />
  );
}

const chartConfig = {
  currentYear: {
    label: 'Current Year',
    color: 'var(--color-primary)',
  },
  lastYear: {
    label: 'Last Year',
    color: 'var(--color-muted-foreground)',
  },
} satisfies ChartConfig;

// Map month names to month indices (0-based)
const monthIndex: Record<string, number> = {
  Jan: 0,
  Feb: 1,
  Mar: 2,
  Apr: 3,
  May: 4,
  Jun: 5,
  Jul: 6,
  Aug: 7,
  Sep: 8,
  Oct: 9,
  Nov: 10,
  Dec: 11,
};

export function FinancialOverview() {
  const isDemo = isDemoMode();
  const { data: serverBudget } = useServerBudget();
  const { data: serverTransactions } = useServerTransactions();

  const [date, setDate] = useState<DateRange | undefined>({
    from: new Date(2026, 0, 1),
    to: new Date(2026, 11, 31),
  });

  const filteredData = useMemo(() => {
    if (!date?.from || !date?.to) return financialOverview;
    let fromMonth = date.from.getMonth();
    let toMonth = date.to.getMonth();
    // Ensure at least 3 months are shown for readability
    if (toMonth - fromMonth < 2) {
      fromMonth = Math.max(0, fromMonth - 1);
      toMonth = Math.min(11, toMonth + 1);
    }
    return financialOverview.filter((d) => {
      const m = monthIndex[d.month];
      return m >= fromMonth && m <= toMonth;
    });
  }, [date]);

  const totals = useMemo(() => {
    const current = filteredData.reduce((s, d) => s + d.currentYear, 0);
    const last = filteredData.reduce((s, d) => s + d.lastYear, 0);
    return { current, last };
  }, [filteredData]);

  if (!isDemo && (!serverTransactions || serverTransactions.length === 0)) {
    const totalEnvelopes =
      serverBudget?.reduce((acc, s) => acc + s.envelopes.length, 0) ?? 0;
    const totalAllocated =
      serverBudget?.reduce(
        (acc, s) =>
          acc + s.envelopes.reduce((eAcc, e) => eAcc + e.allocatedPaise, 0),
        0,
      ) ?? 0;

    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">
            Budget & Envelope Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-2">
            <div className="rounded-xl border p-4 bg-muted/20">
              <p className="text-xs text-muted-foreground">Active Envelopes</p>
              <p className="text-2xl font-bold mt-1">{totalEnvelopes}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Budget categories configured
              </p>
            </div>
            <div className="rounded-xl border p-4 bg-muted/20">
              <p className="text-xs text-muted-foreground">Monthly Allocated</p>
              <p className="text-2xl font-bold mt-1 text-primary">
                ₹{(totalAllocated / 100).toLocaleString()}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Total envelope budget
              </p>
            </div>
            <div className="rounded-xl border p-4 bg-muted/20">
              <p className="text-xs text-muted-foreground">
                Total Spent This Month
              </p>
              <p className="text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">
                ₹0.00
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                100% of budget available
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 space-y-0 pb-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <CardTitle className="text-base font-semibold">
            Financial Overview
          </CardTitle>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-primary" />
              Current Year{' '}
              <span className="font-medium text-foreground">
                ${totals.current.toLocaleString('en-US')}
              </span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-muted-foreground/40" />
              Last Year{' '}
              <span className="font-medium text-foreground">
                ${totals.last.toLocaleString('en-US')}
              </span>
            </span>
          </div>
        </div>
        <Popover>
          <PopoverTrigger
            render={
              <Button
                variant="outline"
                className={cn(
                  'h-8 w-full justify-start text-left text-xs font-normal sm:w-[200px]',
                  !date && 'text-muted-foreground',
                )}
              />
            }
          >
            <CalendarIcon className="mr-2 size-3.5" />
            {date?.from ? (
              date.to ? (
                <>
                  {format(date.from, 'MMM yyyy')} -{' '}
                  {format(date.to, 'MMM yyyy')}
                </>
              ) : (
                format(date.from, 'MMM yyyy')
              )
            ) : (
              'Pick a date range'
            )}
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <Calendar
              mode="range"
              defaultMonth={date?.from}
              selected={date}
              onSelect={setDate}
              numberOfMonths={2}
            />
          </PopoverContent>
        </Popover>
      </CardHeader>
      <CardContent className="pt-0">
        <ChartContainer config={chartConfig} className="h-[260px] w-full">
          <AreaChart
            data={filteredData}
            margin={{ top: 8, right: 8, bottom: 0, left: -20 }}
          >
            <defs>
              <linearGradient id="fillCurrent" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--color-primary)"
                  stopOpacity={0.2}
                />
                <stop
                  offset="100%"
                  stopColor="var(--color-primary)"
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              stroke="var(--color-border)"
              strokeOpacity={0.5}
            />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              fontSize={12}
              tickMargin={8}
              stroke="var(--color-muted-foreground)"
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              fontSize={12}
              tickMargin={8}
              stroke="var(--color-muted-foreground)"
              tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(label) => label}
                  formatter={(value) =>
                    `$${Number(value).toLocaleString('en-US')}`
                  }
                />
              }
            />
            <Area
              dataKey="lastYear"
              type="linear"
              stroke="var(--color-muted-foreground)"
              strokeOpacity={0.3}
              strokeWidth={1.5}
              fill="transparent"
              dot={
                <SquareDot
                  fill="var(--color-muted-foreground)"
                  opacity={0.3}
                  size={5}
                />
              }
            />
            <Area
              dataKey="currentYear"
              type="linear"
              stroke="var(--color-primary)"
              strokeWidth={2}
              fill="url(#fillCurrent)"
              dot={<SquareDot fill="var(--color-primary)" size={6} />}
              activeDot={<SquareDot fill="var(--color-primary)" size={9} />}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
