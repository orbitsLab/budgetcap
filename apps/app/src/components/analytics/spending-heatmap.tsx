'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { cn } from '@budgetcap/ui/lib/utils';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ReportsPayload } from '@/hooks/use-server-reports';
import { formatCurrency, getLocale } from '@/lib/currency';
import {
  currentMonthKey,
  formatMonthKey,
  type MonthKey,
  todayInputValue,
  toMonthKey,
} from '@/lib/dates';
import { formatTransactionDate } from '@/lib/transactions';

type Range = 'last12' | number;

type HeatmapDay = {
  key: string;
  date: Date;
  amount: number;
  /** False for padding days outside the range and for days after today. */
  inRange: boolean;
  label: string;
};

const dayLabelStyle: Intl.DateTimeFormatOptions = {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
};

function dateKey(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

/**
 * First and last day shown for a range, widened to whole Sunday–Saturday
 * weeks, plus the days that actually belong to the range.
 */
function rangeBounds(range: Range) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const first =
    range === 'last12'
      ? new Date(today.getFullYear() - 1, today.getMonth(), today.getDate() + 1)
      : new Date(range, 0, 1);
  const last = range === 'last12' ? today : new Date(range, 11, 31);
  const start = new Date(first);
  start.setDate(first.getDate() - first.getDay());
  const end = new Date(last);
  end.setDate(last.getDate() + (6 - last.getDay()));
  return { start, end, first: dateKey(first), last: dateKey(last) };
}

/**
 * Scrolls a calendar that overflows on narrow screens to its newest weeks.
 * Keyed by range, so it runs again when the range changes.
 */
function scrollToNewest(element: HTMLDivElement | null) {
  if (element) element.scrollLeft = element.scrollWidth;
}

/**
 * GitHub-style calendar of daily spending for the last 12 months or a whole
 * year. Days with spending open that day's expenses; month labels select the
 * month for the rest of the page.
 */
export function SpendingHeatmap({
  reports,
  selectedMonth,
  onSelectMonth,
  isPending,
}: {
  reports: ReportsPayload | null | undefined;
  selectedMonth: MonthKey;
  onSelectMonth: (month: MonthKey) => void;
  isPending: boolean;
}) {
  const [range, setRange] = useState<Range>('last12');
  const [hovered, setHovered] = useState<{
    day: HeatmapDay;
    x: number;
    y: number;
    below: boolean;
  } | null>(null);

  const totals = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const transaction of reports?.transactions ?? []) {
      if (transaction.type !== 'EXPENSE') continue;
      const key = transaction.date.slice(0, 10);
      byDay.set(key, (byDay.get(key) ?? 0) + transaction.amountMinor);
    }
    return byDay;
  }, [reports]);

  // Years with spending, plus the current year, newest first.
  const years = useMemo(() => {
    const found = new Set([new Date().getFullYear()]);
    for (const key of totals.keys()) found.add(Number(key.slice(0, 4)));
    return Array.from(found).sort((a, b) => b - a);
  }, [totals]);

  const { weeks, max, total, activeDays, busiest } = useMemo(() => {
    const { start, end, first, last } = rangeBounds(range);
    const today = todayInputValue();
    const days: HeatmapDay[] = [];
    for (
      const date = new Date(start);
      date <= end;
      date.setDate(date.getDate() + 1)
    ) {
      const key = dateKey(date);
      const inRange = key >= first && key <= last && key <= today;
      days.push({
        key,
        date: new Date(date),
        amount: inRange ? (totals.get(key) ?? 0) : 0,
        inRange,
        label: date.toLocaleDateString(getLocale(), dayLabelStyle),
      });
    }

    const chunks: HeatmapDay[][] = [];
    for (let index = 0; index < days.length; index += 7) {
      chunks.push(days.slice(index, index + 7));
    }
    const spent = days.filter((day) => day.amount > 0);
    const top = spent.reduce<HeatmapDay | null>(
      (best, day) => (!best || day.amount > best.amount ? day : best),
      null,
    );
    return {
      weeks: chunks,
      max: top?.amount ?? 0,
      total: spent.reduce((sum, day) => sum + day.amount, 0),
      activeDays: spent.length,
      busiest: top,
    };
  }, [range, totals]);

  // A label for each month at the week it starts in, skipping labels that
  // would sit on top of the next one.
  const monthLabels = useMemo(() => {
    const labels: { column: number; key: MonthKey; label: string }[] = [];
    weeks.forEach((week, column) => {
      const firstOfMonth = week.find(
        (day) => day.inRange && day.date.getDate() === 1,
      );
      const opener =
        firstOfMonth ?? (column === 0 ? week.find((day) => day.inRange) : null);
      if (!opener) return;
      labels.push({
        column,
        key: toMonthKey(opener.date.getFullYear(), opener.date.getMonth() + 1),
        label: formatMonthKey(
          toMonthKey(opener.date.getFullYear(), opener.date.getMonth() + 1),
          'month',
        ),
      });
    });
    return labels.filter(
      (label, index) =>
        (labels[index + 1]?.column ?? Number.POSITIVE_INFINITY) -
          label.column >=
        3,
    );
  }, [weeks]);

  function level(amount: number): string {
    if (amount === 0 || max === 0) return 'bg-muted';
    const ratio = amount / max;
    if (ratio < 0.25) return 'bg-primary/20';
    if (ratio < 0.5) return 'bg-primary/40';
    if (ratio < 0.75) return 'bg-primary/60';
    return 'bg-primary';
  }

  function showTooltip(day: HeatmapDay, element: HTMLElement) {
    const rect = element.getBoundingClientRect();
    setHovered({
      day,
      x: Math.min(
        Math.max(rect.left + rect.width / 2, 90),
        window.innerWidth - 90,
      ),
      y: rect.top,
      below: rect.top < 90,
    });
  }

  const rangeLabel = range === 'last12' ? 'the last 12 months' : String(range);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-medium">
          Spending activity
        </CardTitle>
        {!isPending && (
          <p className="text-sm text-muted-foreground tabular-nums">
            {formatCurrency(total)} spent in {rangeLabel}
          </p>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4 md:flex-row">
        <div className="min-w-0 flex-1 space-y-3">
          {isPending ? (
            <Skeleton className="h-36 w-full" />
          ) : (
            <>
              <div
                key={range}
                ref={scrollToNewest}
                className="overflow-x-auto pb-1"
              >
                <figure
                  className="m-0 grid min-w-[560px] gap-[3px]"
                  style={{
                    gridTemplateColumns: `28px repeat(${weeks.length}, minmax(0, 1fr))`,
                  }}
                  aria-label={`Daily spending in ${rangeLabel}, ${formatCurrency(total)} total`}
                >
                  {monthLabels.map((month) => (
                    <button
                      key={`${month.column}-${month.key}`}
                      type="button"
                      onClick={() => onSelectMonth(month.key)}
                      disabled={month.key > currentMonthKey()}
                      aria-label={`Show ${formatMonthKey(month.key)}`}
                      aria-pressed={month.key === selectedMonth}
                      className={cn(
                        'mb-1 w-max rounded-sm text-left text-[11px] leading-none text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
                        month.key === selectedMonth &&
                          'font-medium text-foreground',
                      )}
                      style={{
                        gridColumnStart: month.column + 2,
                        gridRowStart: 1,
                      }}
                    >
                      {month.label}
                    </button>
                  ))}

                  {[
                    { label: 'Mon', row: 3 },
                    { label: 'Wed', row: 5 },
                    { label: 'Fri', row: 7 },
                  ].map((weekday) => (
                    <span
                      key={weekday.label}
                      className="self-center pr-1.5 text-right text-[11px] leading-none text-muted-foreground"
                      style={{ gridColumn: 1, gridRow: weekday.row }}
                    >
                      {weekday.label}
                    </span>
                  ))}

                  {weeks.map((week, column) =>
                    week.map((day, row) => {
                      const style = {
                        gridColumn: column + 2,
                        gridRow: row + 2,
                      };
                      if (!day.inRange) {
                        return (
                          <span
                            key={day.key}
                            aria-hidden="true"
                            className="aspect-square"
                            style={style}
                          />
                        );
                      }
                      const hover = {
                        onMouseEnter: (event: React.MouseEvent<HTMLElement>) =>
                          showTooltip(day, event.currentTarget),
                        onMouseLeave: () => setHovered(null),
                      };
                      // Days with spending link to that day's expenses.
                      return day.amount > 0 ? (
                        <Link
                          key={day.key}
                          href={`/app/transactions?type=EXPENSE&day=${day.key}`}
                          aria-label={`${day.label}: ${formatCurrency(day.amount)} spent`}
                          className={cn(
                            'aspect-square rounded-[3px] hover:ring-2 hover:ring-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                            level(day.amount),
                          )}
                          style={style}
                          onFocus={(event) =>
                            showTooltip(day, event.currentTarget)
                          }
                          onBlur={() => setHovered(null)}
                          {...hover}
                        />
                      ) : (
                        <span
                          key={day.key}
                          aria-hidden="true"
                          className="aspect-square rounded-[3px] bg-muted"
                          style={style}
                          {...hover}
                        />
                      );
                    }),
                  )}
                </figure>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="tabular-nums">
                  {activeDays === 0
                    ? 'No spending recorded.'
                    : `Spent on ${activeDays} ${activeDays === 1 ? 'day' : 'days'}${
                        busiest
                          ? ` · biggest day ${formatTransactionDate(busiest.date)}, ${formatCurrency(busiest.amount)}`
                          : ''
                      }`}
                </span>
                <span className="flex items-center gap-1.5" aria-hidden="true">
                  Less
                  <span className="size-2.5 rounded-[2px] bg-muted" />
                  <span className="size-2.5 rounded-[2px] bg-primary/20" />
                  <span className="size-2.5 rounded-[2px] bg-primary/40" />
                  <span className="size-2.5 rounded-[2px] bg-primary/60" />
                  <span className="size-2.5 rounded-[2px] bg-primary" />
                  More
                </span>
              </div>
            </>
          )}
        </div>

        <fieldset className="flex shrink-0 gap-1 overflow-x-auto md:w-36 md:flex-col">
          <legend className="sr-only">Calendar range</legend>
          {(['last12', ...years] as Range[]).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setRange(option)}
              aria-pressed={range === option}
              className={cn(
                'shrink-0 rounded-md px-3 py-1.5 text-left text-sm whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                range === option
                  ? 'bg-primary font-medium text-primary-foreground'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {option === 'last12' ? 'Last 12 months' : option}
            </button>
          ))}
        </fieldset>
      </CardContent>

      {hovered &&
        createPortal(
          <div
            className="pointer-events-none fixed z-50 min-w-36 rounded-md bg-foreground px-2.5 py-1.5 text-xs text-background shadow-md"
            style={{
              left: hovered.x,
              top: hovered.below ? hovered.y + 20 : hovered.y - 8,
              transform: hovered.below
                ? 'translate(-50%, 0)'
                : 'translate(-50%, -100%)',
            }}
          >
            <p className="font-medium">{hovered.day.label}</p>
            <p className="tabular-nums">
              {hovered.day.amount > 0
                ? `${formatCurrency(hovered.day.amount)} spent`
                : 'No spending'}
            </p>
          </div>,
          document.body,
        )}
    </Card>
  );
}
