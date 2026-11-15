'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { ReportsPayload } from '@/hooks/use-server-reports';
import { formatCurrency } from '@/lib/currency';

const WEEKS = 53;
const CELL_SIZE = 10;

type HeatmapDay = {
  date: Date;
  key: string;
  amount: number;
  label: string;
};

function dateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function SpendingHeatmap({
  reports,
  isPending,
}: {
  reports: ReportsPayload | null | undefined;
  isPending: boolean;
}) {
  const [hovered, setHovered] = useState<{
    day: HeatmapDay;
    x: number;
    y: number;
    below: boolean;
  } | null>(null);

  const { days, max, total } = useMemo(() => {
    const totals = new Map<string, number>();
    for (const transaction of reports?.transactions ?? []) {
      if (transaction.type !== 'EXPENSE') continue;
      const key = transaction.date.slice(0, 10);
      totals.set(key, (totals.get(key) ?? 0) + transaction.amountInPaise);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const end = new Date(today);
    end.setDate(today.getDate() + (6 - today.getDay()));
    const start = new Date(end);
    start.setDate(end.getDate() - (WEEKS * 7 - 1));

    const values = Array.from({ length: WEEKS * 7 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      const key = dateKey(date);
      return {
        date,
        key,
        amount: totals.get(key) ?? 0,
        label: date.toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
      };
    });

    return {
      days: values,
      max: Math.max(...values.map((value) => value.amount), 0),
      total: values.reduce((sum, value) => sum + value.amount, 0),
    };
  }, [reports]);

  const weeks = useMemo(() => {
    const chunks: HeatmapDay[][] = [];
    for (let index = 0; index < days.length; index += 7) {
      chunks.push(days.slice(index, index + 7));
    }
    return chunks;
  }, [days]);

  const months = useMemo(() => {
    const labels: { column: number; label: string }[] = [];
    let previousMonth = -1;

    weeks.forEach((week, column) => {
      const firstDay = week[0];
      if (!firstDay) return;

      if (firstDay.date.getMonth() !== previousMonth) {
        labels.push({
          column,
          label: firstDay.date.toLocaleDateString('en-IN', {
            month: 'short',
          }),
        });
        previousMonth = firstDay.date.getMonth();
      }
    });

    return labels;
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

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base font-medium">
          Spending activity
        </CardTitle>
        <span className="text-xs text-muted-foreground">Last 12 months</span>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <div className="space-y-3">
            <div className="overflow-x-auto pb-1">
              <div
                className="grid min-w-max gap-[2px]"
                style={{
                  gridTemplateColumns: `28px repeat(${weeks.length}, ${CELL_SIZE}px)`,
                  gridTemplateRows: `14px repeat(7, ${CELL_SIZE}px)`,
                }}
                role="img"
                aria-label={`Daily spending over the last 12 months, ${formatCurrency(total)} total`}
              >
                {months.map((month) => (
                  <span
                    key={`${month.column}-${month.label}`}
                    className="whitespace-nowrap text-[10px] leading-none text-muted-foreground"
                    style={{
                      gridColumnStart: month.column + 2,
                      gridRowStart: 1,
                    }}
                  >
                    {month.label}
                  </span>
                ))}

                {[
                  { label: 'Mon', row: 3 },
                  { label: 'Wed', row: 5 },
                  { label: 'Fri', row: 7 },
                ].map((weekday) => (
                  <span
                    key={weekday.label}
                    className="pr-1.5 text-right text-[10px] leading-none text-muted-foreground"
                    style={{ gridColumn: 1, gridRow: weekday.row }}
                  >
                    {weekday.label}
                  </span>
                ))}

                {weeks.map((week, column) =>
                  week.map((day, row) => (
                    <button
                      key={day.key}
                      type="button"
                      tabIndex={-1}
                      aria-label={`${day.label}: ${
                        day.amount > 0
                          ? `${formatCurrency(day.amount)} spent`
                          : 'No spending'
                      }`}
                      className={`cursor-default rounded-[2px] border-0 p-0 ${level(
                        day.amount,
                      )}`}
                      style={{
                        gridColumn: column + 2,
                        gridRow: row + 2,
                      }}
                      onMouseEnter={(event) =>
                        showTooltip(day, event.currentTarget)
                      }
                      onMouseLeave={() => setHovered(null)}
                      onFocus={(event) => showTooltip(day, event.currentTarget)}
                      onBlur={() => setHovered(null)}
                    />
                  )),
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
              <span>Less</span>
              <span className="size-2.5 rounded-[2px] bg-muted" />
              <span className="size-2.5 rounded-[2px] bg-primary/20" />
              <span className="size-2.5 rounded-[2px] bg-primary/40" />
              <span className="size-2.5 rounded-[2px] bg-primary/60" />
              <span className="size-2.5 rounded-[2px] bg-primary" />
              <span>More</span>
            </div>
          </div>
        )}
      </CardContent>

      {hovered &&
        createPortal(
          <div
            className="pointer-events-none fixed z-50 min-w-36 rounded-md bg-foreground px-2.5 py-1.5 text-xs text-background shadow-md"
            style={{
              left: hovered.x,
              top: hovered.below ? hovered.y + CELL_SIZE + 8 : hovered.y - 8,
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
