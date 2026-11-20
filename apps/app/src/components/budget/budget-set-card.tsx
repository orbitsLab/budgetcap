'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { cn } from '@budgetcap/ui/lib/utils';
import { BudgetEnvelopeRow } from '@/components/budget/budget-envelope-row';
import type { EnvelopeSetWithData, EnvelopeWithData } from '@/hooks/use-budget';
import { setTotals } from '@/lib/budget';
import { formatCurrency } from '@/lib/currency';
import type { MonthKey } from '@/lib/dates';

/**
 * One envelope set: what is left in it, its spending against the budget,
 * and a row per envelope under shared column headings.
 */
export function BudgetSetCard({
  set,
  month,
  previousMonth,
  lastMonthSpent,
  onCover,
}: {
  set: EnvelopeSetWithData;
  month: MonthKey;
  previousMonth: MonthKey;
  lastMonthSpent: Map<string, number>;
  onCover: (envelope: EnvelopeWithData) => void;
}) {
  const totals = setTotals(set);
  const overspent = set.envelopes.filter(
    (envelope) => envelope.availableMinor < 0,
  ).length;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <CardTitle className="truncate text-base font-medium">
              {set.name}
            </CardTitle>
            <CardDescription className="tabular-nums">
              {formatCurrency(totals.spent)} spent of{' '}
              {formatCurrency(totals.allocated)} budgeted
              {totals.movedOut > 0 &&
                ` · ${formatCurrency(totals.movedOut)} moved out`}
              {overspent > 0 && (
                <span className="text-destructive">
                  {' '}
                  · {overspent} overspent
                </span>
              )}
            </CardDescription>
          </div>
          <div className="shrink-0 text-right">
            <p
              className={cn(
                'text-base font-semibold tabular-nums',
                totals.available < 0 && 'text-destructive',
              )}
            >
              {formatCurrency(totals.available)}
            </p>
            <p className="text-xs text-muted-foreground">left</p>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {set.envelopes.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">
            This set has no active envelopes.
          </p>
        ) : (
          <>
            <div
              className="hidden grid-cols-[minmax(0,1fr)_9rem_9rem] gap-x-6 border-b pb-2 text-xs text-muted-foreground sm:grid"
              aria-hidden="true"
            >
              <span>Envelope</span>
              <span className="text-right">Budgeted</span>
              <span className="text-right">Left</span>
            </div>
            <ul className="divide-y">
              {set.envelopes.map((envelope) => (
                <BudgetEnvelopeRow
                  key={envelope.id}
                  envelope={envelope}
                  month={month}
                  previousMonth={previousMonth}
                  lastMonthSpentMinor={lastMonthSpent.get(envelope.id)}
                  onCover={() => onCover(envelope)}
                />
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/** Loading state shaped like a set card with `rows` envelope rows. */
export function BudgetSetCardSkeleton({ rows }: { rows: number }) {
  return (
    <Card aria-hidden="true">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3.5 w-full max-w-64" />
          </div>
          <div className="shrink-0 space-y-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="ml-auto h-3 w-8" />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="hidden grid-cols-[minmax(0,1fr)_9rem_9rem] gap-x-6 border-b pb-2 sm:grid">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="ml-auto h-3 w-16" />
          <Skeleton className="ml-auto h-3 w-10" />
        </div>
        <div className="divide-y">
          {Array.from({ length: rows }, (_, index) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: placeholders have no identity
              key={index}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3.5 sm:grid-cols-[minmax(0,1fr)_9rem_9rem] sm:gap-x-6"
            >
              <div className="col-span-2 space-y-2 sm:col-span-1">
                <div className="flex items-center justify-between">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-3 w-8" />
                </div>
                <Skeleton className="h-1.5 w-full rounded-full" />
                <Skeleton className="h-3 w-56" />
              </div>
              <Skeleton className="h-4 w-24 sm:ml-auto" />
              <Skeleton className="ml-auto h-4 w-20" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
