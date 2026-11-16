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
  summaryColor,
} from '@/components/summary-card';
import type { DashboardSummary, EnvelopeSetWithData } from '@/hooks/use-budget';
import { setTotals } from '@/lib/budget';
import { formatCurrency } from '@/lib/currency';

/**
 * The month at a glance: what is left to budget, how income is split across
 * envelope sets, and the month's income, budget, spending and money left.
 * Picking a set in the legend shows only that set below.
 */
export function BudgetSummary({
  summary,
  sets,
  selectedSetId,
  onSelectSet,
  onClearSet,
}: {
  summary: DashboardSummary | null | undefined;
  sets: EnvelopeSetWithData[];
  selectedSetId: string | null;
  onSelectSet: (id: string) => void;
  onClearSet: () => void;
}) {
  if (!summary) return <SummaryCardSkeleton stats={4} legend={3} />;

  const groups = sets.map((set, index) => ({
    id: set.id,
    name: set.name,
    color: summaryColor(index),
    ...setTotals(set),
  }));
  const selected = groups.find((group) => group.id === selectedSetId);
  const spent = groups.reduce((sum, group) => sum + group.spent, 0);
  const income = summary.totalIncomePaise;
  const allocated = summary.totalAllocatedPaise;
  const unbudgeted = Math.max(summary.toBudgetPaise, 0);
  // Bar base: income, or the allocations when they are larger.
  const base = Math.max(income, allocated);
  const share = (paise: number) =>
    base > 0 ? (Math.max(paise, 0) / base) * 100 : 0;

  const overAllocated = summary.toBudgetPaise < 0;
  const headline = selected
    ? {
        label: `${selected.name} · left this month`,
        paise: selected.available,
      }
    : {
        label: overAllocated ? 'Over-allocated' : 'Left to budget',
        paise: summary.toBudgetPaise,
      };
  const pill = selected
    ? setPill(selected)
    : incomePill(income, allocated, overAllocated);

  const stats = selected
    ? [
        { label: 'Budgeted', paise: selected.allocated },
        { label: 'Spent', paise: selected.spent },
        ...(selected.movedOut > 0
          ? [{ label: 'Moved out', paise: selected.movedOut }]
          : []),
      ]
    : [
        { label: 'Income', paise: income },
        { label: 'Budgeted', paise: allocated },
        { label: 'Spent', paise: spent },
        { label: 'Left in envelopes', paise: summary.availablePaise },
      ];

  return (
    <SummaryCard onClear={selectedSetId ? onClearSet : undefined}>
      <SummaryHeadline
        label={headline.label}
        paise={headline.paise}
        negative={headline.paise < 0}
        onClear={selected ? onClearSet : undefined}
        pill={<SummaryPill tone={pill.tone}>{pill.text}</SummaryPill>}
      >
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4 lg:flex lg:gap-8">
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

      {groups.length > 0 && base > 0 && (
        <div className="space-y-3">
          <SummaryBar
            ariaLabel={[
              ...groups.map(
                (group) =>
                  `${group.name} ${Math.round(share(group.allocated))}%`,
              ),
              `Not budgeted ${Math.round(share(unbudgeted))}%`,
            ].join(', ')}
            segments={groups.map((group) => ({
              key: group.id,
              color: group.color,
              percent: share(group.allocated),
              dimmed: Boolean(selectedSetId && selectedSetId !== group.id),
            }))}
          />

          <SummaryLegend className="sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((group) => {
              const isSelected = selectedSetId === group.id;
              return (
                <li key={group.id}>
                  <SummaryLegendButton
                    selected={isSelected}
                    onClick={() => onSelectSet(group.id)}
                  >
                    <SummaryLegendRow
                      leading={<SummaryDot color={group.color} />}
                      label={group.name}
                      amount={formatCurrency(group.allocated)}
                      detail={`${Math.round(share(group.allocated))}%`}
                    />
                  </SummaryLegendButton>
                </li>
              );
            })}
            {unbudgeted > 0 && (
              <li className="flex items-center gap-2.5 px-2 py-1.5">
                <SummaryLegendRow
                  leading={<SummaryDot color="bg-muted-foreground/25" />}
                  label="Not budgeted"
                  amount={formatCurrency(unbudgeted)}
                  detail={`${Math.round(share(unbudgeted))}%`}
                  muted
                />
              </li>
            )}
          </SummaryLegend>
        </div>
      )}
    </SummaryCard>
  );
}

/** Pill for the whole month: how much of income is in envelopes. */
function incomePill(
  income: number,
  allocated: number,
  overAllocated: boolean,
): { text: string; tone: SummaryTone } {
  if (overAllocated) {
    return {
      text: `${formatCurrency(allocated - income)} more budgeted than came in`,
      tone: 'negative',
    };
  }
  if (income === 0)
    return { text: 'No income this month yet', tone: 'neutral' };
  const percent = Math.round((allocated / income) * 100);
  return {
    text:
      percent >= 100
        ? 'Every rupee has a job'
        : `${percent}% of income budgeted`,
    tone: 'positive',
  };
}

/** Pill for a picked set: how much of its budget is spent. */
function setPill(group: {
  allocated: number;
  spent: number;
  available: number;
}): {
  text: string;
  tone: SummaryTone;
} {
  if (group.available < 0) {
    return {
      text: `${formatCurrency(-group.available)} overspent`,
      tone: 'negative',
    };
  }
  if (group.allocated === 0)
    return { text: 'Nothing budgeted', tone: 'neutral' };
  if (group.spent <= 0) return { text: 'Nothing spent yet', tone: 'neutral' };
  const percent = Math.round((group.spent / group.allocated) * 100);
  return { text: `${percent}% of budget spent`, tone: 'positive' };
}
