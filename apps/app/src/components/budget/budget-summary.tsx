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
import { currencyUnit, formatCurrency } from '@/lib/currency';
import { formatPercent, percentOf } from '@/lib/percent';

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
  const income = summary.totalIncomeMinor;
  const starting = summary.startingBalanceMinor;
  // Money that can be budgeted: income plus opening balances of accounts that start this month.
  const budgetable = income + starting;
  const allocated = summary.totalAllocatedMinor;
  const unbudgeted = Math.max(summary.toBudgetMinor, 0);
  // Bar base: budgetable money, or the allocations when they are larger.
  const base = Math.max(budgetable, allocated);
  const share = (minor: number) => percentOf(Math.max(minor, 0), base);

  const overAllocated = summary.toBudgetMinor < 0;
  const headline = selected
    ? {
        label: `${selected.name} · left this month`,
        minor: selected.available,
      }
    : {
        label: overAllocated ? 'Over-allocated' : 'Left to budget',
        minor: summary.toBudgetMinor,
      };
  const pill = selected
    ? setPill(selected)
    : incomePill(budgetable, allocated, overAllocated, starting !== 0);

  const stats = selected
    ? [
        { label: 'Budgeted', minor: selected.allocated },
        { label: 'Spent', minor: selected.spent },
        ...(selected.movedOut > 0
          ? [{ label: 'Moved out', minor: selected.movedOut }]
          : []),
      ]
    : [
        { label: 'Income', minor: income },
        ...(starting !== 0
          ? [{ label: 'Starting balance', minor: starting }]
          : []),
        { label: 'Budgeted', minor: allocated },
        { label: 'Spent', minor: spent },
        { label: 'Left in envelopes', minor: summary.availableMinor },
      ];

  return (
    <SummaryCard onClear={selectedSetId ? onClearSet : undefined}>
      <SummaryHeadline
        label={headline.label}
        minor={headline.minor}
        negative={headline.minor < 0}
        onClear={selected ? onClearSet : undefined}
        pill={<SummaryPill tone={pill.tone}>{pill.text}</SummaryPill>}
      >
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4 lg:flex lg:flex-wrap lg:gap-8">
          {stats.map((stat) => (
            <div key={stat.label} className="space-y-0.5">
              <dt className="text-xs text-muted-foreground">{stat.label}</dt>
              <dd
                className={cn(
                  'text-sm font-medium tabular-nums',
                  stat.minor < 0 && 'text-destructive',
                )}
              >
                {formatCurrency(stat.minor)}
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
                  `${group.name} ${formatPercent(share(group.allocated))}`,
              ),
              `Not budgeted ${formatPercent(share(unbudgeted))}`,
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
                      detail={formatPercent(share(group.allocated))}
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
                  detail={formatPercent(share(unbudgeted))}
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

/**
 * Pill for the whole month: how much of the budgetable money is in envelopes.
 * Names the starting balance too when an account starts this month.
 */
function incomePill(
  budgetable: number,
  allocated: number,
  overAllocated: boolean,
  hasStarting: boolean,
): { text: string; tone: SummaryTone } {
  const source = hasStarting ? 'income and starting balance' : 'income';
  if (overAllocated) {
    return {
      text: `${formatCurrency(allocated - budgetable)} more budgeted than your ${source}`,
      tone: 'negative',
    };
  }
  if (budgetable === 0)
    return { text: 'No income this month yet', tone: 'neutral' };
  const percent = percentOf(allocated, budgetable);
  return {
    text:
      percent >= 100
        ? `Every ${currencyUnit()} has a job`
        : `${formatPercent(percent)} of ${source} budgeted`,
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
  const percent = percentOf(group.spent, group.allocated);
  return {
    text: `${formatPercent(percent)} of budget spent`,
    tone: 'positive',
  };
}
