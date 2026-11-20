'use client';

import { ArrowDownRightIcon, ArrowUpRightIcon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import {
  SummaryBar,
  SummaryCard,
  SummaryCardSkeleton,
  SummaryDot,
  SummaryHeadline,
  SummaryLegend,
  SummaryLegendRow,
  SummaryPill,
} from '@/components/summary-card';
import { formatCurrency } from '@/lib/currency';
import { formatPercent, percentOf } from '@/lib/percent';

interface MonthTotals {
  income: number;
  spending: number;
  net: number;
}

/** Share of income kept, as a percentage with 2 decimals, or `null` without income. */
export function savingsRate(totals: MonthTotals): number | null {
  return totals.income > 0 ? percentOf(totals.net, totals.income) : null;
}

/**
 * The month in one card: what was kept, the savings rate against the
 * compared month, income and spending with their change, and a bar of
 * income split into spent and kept.
 */
export function AnalyticsSummary({
  monthLabel,
  compareLabel,
  current,
  compared,
  isPending,
}: {
  /** Selected month, e.g. `November`. */
  monthLabel: string;
  /** Compared month, e.g. `Oct`. */
  compareLabel: string;
  current: MonthTotals;
  compared: MonthTotals;
  isPending: boolean;
}) {
  if (isPending) return <SummaryCardSkeleton stats={2} legend={2} />;

  const rate = savingsRate(current);
  const comparedRate = savingsRate(compared);
  const negative = current.net < 0;

  // Bar base: income, or spending when more went out than came in.
  const base = Math.max(current.income, current.spending);
  const share = (minor: number) => percentOf(Math.max(minor, 0), base);
  const segments = [
    {
      label: 'Spent',
      minor: current.spending,
      color: 'bg-destructive/70',
    },
    { label: 'Kept', minor: Math.max(current.net, 0), color: 'bg-primary' },
  ];

  return (
    <SummaryCard>
      <SummaryHeadline
        label={`${negative ? 'Overspent' : 'Kept'} in ${monthLabel}`}
        minor={current.net}
        negative={negative}
        pill={
          <RatePill
            rate={rate}
            comparedRate={comparedRate}
            compareLabel={compareLabel}
          />
        }
      >
        <dl className="grid grid-cols-2 gap-x-8 gap-y-3 lg:flex">
          <ChangeStat
            label="Income"
            minor={current.income}
            change={current.income - compared.income}
            compareLabel={compareLabel}
            upIsGood
          />
          <ChangeStat
            label="Spending"
            minor={current.spending}
            change={current.spending - compared.spending}
            compareLabel={compareLabel}
            upIsGood={false}
          />
        </dl>
      </SummaryHeadline>

      {base > 0 && (
        <div className="space-y-3">
          <SummaryBar
            ariaLabel={segments
              .map(
                (segment) =>
                  `${segment.label} ${formatPercent(share(segment.minor))}`,
              )
              .join(', ')}
            segments={segments.map((segment) => ({
              key: segment.label,
              color: segment.color,
              percent: share(segment.minor),
            }))}
          />
          <SummaryLegend className="mx-0 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
            {segments.map((segment) => (
              <li
                key={segment.label}
                className="flex items-center gap-2.5 py-0.5"
              >
                <SummaryLegendRow
                  leading={<SummaryDot color={segment.color} />}
                  label={
                    <>
                      {segment.label}
                      <span className="text-muted-foreground"> of income</span>
                    </>
                  }
                  amount={formatCurrency(segment.minor)}
                  detail={formatPercent(share(segment.minor))}
                />
              </li>
            ))}
          </SummaryLegend>
        </div>
      )}
    </SummaryCard>
  );
}

/** Savings rate with its change in points against the compared month. */
function RatePill({
  rate,
  comparedRate,
  compareLabel,
}: {
  rate: number | null;
  comparedRate: number | null;
  compareLabel: string;
}) {
  if (rate === null) {
    return <SummaryPill tone="neutral">No income this month</SummaryPill>;
  }

  // Rounded so float subtraction never shows more than 2 decimals.
  const change =
    comparedRate === null
      ? null
      : Math.round((rate - comparedRate) * 100) / 100;
  return (
    <SummaryPill tone={rate < 0 ? 'negative' : 'positive'} className="gap-1">
      {formatPercent(rate)} of income kept
      {change !== null && (
        <span className="font-normal opacity-80">
          {' · '}
          {change === 0
            ? `same as ${compareLabel}`
            : `${change > 0 ? '↑' : '↓'} ${Math.abs(change).toFixed(2)} pts vs ${compareLabel}`}
        </span>
      )}
    </SummaryPill>
  );
}

/**
 * A figure with its change against the compared month, green when the
 * change is good for the budget and red when it is not.
 */
function ChangeStat({
  label,
  minor,
  change,
  compareLabel,
  upIsGood,
}: {
  label: string;
  minor: number;
  change: number;
  compareLabel: string;
  upIsGood: boolean;
}) {
  const Icon = change > 0 ? ArrowUpRightIcon : ArrowDownRightIcon;
  const good = change > 0 === upIsGood;

  return (
    <div className="space-y-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium tabular-nums">
        {formatCurrency(minor)}
      </dd>
      <dd
        className={cn(
          'flex items-center gap-0.5 text-xs tabular-nums',
          change === 0
            ? 'text-muted-foreground'
            : good
              ? 'text-accent-foreground'
              : 'text-destructive',
        )}
      >
        {change === 0 ? (
          `Same as ${compareLabel}`
        ) : (
          <>
            <Icon className="size-3" aria-hidden="true" />
            <span className="sr-only">{change > 0 ? 'Up' : 'Down'}</span>
            {formatCurrency(Math.abs(change))}
            <span className="text-muted-foreground">vs {compareLabel}</span>
          </>
        )}
      </dd>
    </div>
  );
}
