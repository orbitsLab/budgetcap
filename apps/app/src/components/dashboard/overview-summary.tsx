'use client';

import { cn } from '@budgetcap/ui/lib/utils';
import {
  SummaryBar,
  SummaryCard,
  SummaryCardSkeleton,
  SummaryDot,
  SummaryHeadline,
  SummaryLegend,
  SummaryLegendButton,
  SummaryLegendRow,
  SummaryPill,
  type SummaryTone,
} from '@/components/summary-card';
import type { DashboardSummary, EnvelopeSetWithData } from '@/hooks/use-budget';
import { setTotals } from '@/lib/budget';
import { formatCurrency } from '@/lib/currency';
import { formatPercent, percentOf } from '@/lib/percent';

/** Part of the envelope money picked in the overview legend. */
export type OverviewFocus = 'spent' | 'left';

/**
 * The month at a glance: money still left to spend in envelopes (goal
 * savings are counted apart), how much of that money is spent, and the
 * month's income, budget, spending, goal savings and unbudgeted income.
 * Picking Spent or Left in the legend shows that amount in the headline and
 * re-sorts the budget progress below.
 */
export function OverviewSummary({
  summary,
  sets,
  focus,
  onFocus,
  onClearFocus,
}: {
  summary: DashboardSummary | null | undefined;
  /** Undefined while the budget loads. */
  sets: EnvelopeSetWithData[] | null | undefined;
  focus: OverviewFocus | null;
  onFocus: (focus: OverviewFocus) => void;
  onClearFocus: () => void;
}) {
  if (!summary || !sets) return <SummaryCardSkeleton stats={4} legend={2} />;

  const spent = sets.reduce((sum, set) => sum + setTotals(set).spent, 0);
  const envelopes = sets.flatMap((set) => set.envelopes);
  const inGoals = envelopes
    .filter((envelope) => envelope.isGoal)
    .reduce((sum, envelope) => sum + envelope.availablePaise, 0);
  // Spending money only: what goals hold is saved, not left to spend.
  const left = summary.availablePaise - inGoals;
  const overAllocated = summary.toBudgetPaise < 0;
  // Bar base: what the envelopes held this month, spent plus what is left.
  const base = spent + Math.max(left, 0);
  const share = (paise: number) => percentOf(Math.max(paise, 0), base);
  const segments = [
    { key: 'spent', label: 'Spent', paise: spent, color: 'bg-primary/35' },
    {
      key: 'left',
      label: 'Left',
      paise: Math.max(left, 0),
      color: 'bg-primary',
    },
  ] as const;
  const selected = segments.find((segment) => segment.key === focus);

  const pill: { text: string; tone: SummaryTone } = selected
    ? {
        text: `${formatPercent(share(selected.paise))} of envelope money`,
        tone: 'neutral',
      }
    : spentPill(spent, left, base);
  const stats = [
    { label: 'Income', paise: summary.totalIncomePaise },
    { label: 'Budgeted', paise: summary.totalAllocatedPaise },
    { label: 'Spent', paise: spent },
    ...(inGoals !== 0 ? [{ label: 'Saved in goals', paise: inGoals }] : []),
    {
      label: overAllocated ? 'Over-allocated' : 'Not budgeted',
      paise: summary.toBudgetPaise,
    },
  ];

  return (
    <SummaryCard onClear={focus ? onClearFocus : undefined}>
      <SummaryHeadline
        label={
          selected
            ? `${selected.label} in envelopes this month`
            : 'Left to spend this month'
        }
        paise={selected ? selected.paise : left}
        negative={!selected && left < 0}
        onClear={focus ? onClearFocus : undefined}
        pill={<SummaryPill tone={pill.tone}>{pill.text}</SummaryPill>}
      >
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:flex lg:flex-wrap lg:gap-8">
          {stats.map((stat) => (
            <div key={stat.label} className="space-y-0.5">
              <dt className="text-xs text-muted-foreground">{stat.label}</dt>
              <dd
                className={cn(
                  'text-sm font-medium tabular-nums',
                  stat.paise < 0 && 'text-destructive',
                )}
              >
                {formatCurrency(stat.paise)}
              </dd>
            </div>
          ))}
        </dl>
      </SummaryHeadline>

      {base > 0 && (
        <div className="space-y-3">
          <SummaryBar
            ariaLabel={segments
              .map(
                (segment) =>
                  `${segment.label} ${formatPercent(share(segment.paise))}`,
              )
              .join(', ')}
            segments={segments.map((segment) => ({
              key: segment.key,
              color: segment.color,
              percent: share(segment.paise),
              dimmed: Boolean(focus && focus !== segment.key),
            }))}
          />
          <SummaryLegend className="sm:grid-cols-2 lg:grid-cols-3">
            {segments.map((segment) => (
              <li key={segment.key}>
                <SummaryLegendButton
                  selected={focus === segment.key}
                  onClick={() => onFocus(segment.key)}
                >
                  <SummaryLegendRow
                    leading={<SummaryDot color={segment.color} />}
                    label={
                      <>
                        {segment.label}
                        <span className="text-muted-foreground">
                          {' '}
                          in envelopes
                        </span>
                      </>
                    }
                    amount={formatCurrency(segment.paise)}
                    detail={formatPercent(share(segment.paise))}
                  />
                </SummaryLegendButton>
              </li>
            ))}
          </SummaryLegend>
        </div>
      )}
    </SummaryCard>
  );
}

/** Pill with the share of envelope money spent, or the overspent amount. */
function spentPill(
  spent: number,
  left: number,
  base: number,
): { text: string; tone: SummaryTone } {
  if (left < 0) {
    return { text: `${formatCurrency(-left)} overspent`, tone: 'negative' };
  }
  if (base === 0) return { text: 'Nothing budgeted yet', tone: 'neutral' };
  if (spent === 0) return { text: 'Nothing spent yet', tone: 'neutral' };
  return {
    text: `${formatPercent(percentOf(spent, base))} of envelope money spent`,
    tone: 'positive',
  };
}
