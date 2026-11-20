'use client';

import {
  SummaryBar,
  SummaryCard,
  SummaryDot,
  SummaryHeadline,
  SummaryLegend,
  SummaryLegendButton,
  SummaryLegendRow,
  SummaryPill,
  summaryColor,
} from '@/components/summary-card';
import type { EnvelopeSetWithEnvelopes } from '@/hooks/use-server-budget';
import { setDefaultTotal } from '@/lib/budget';
import { formatCurrency } from '@/lib/currency';
import { formatPercent, percentOf } from '@/lib/percent';

/**
 * What the envelopes ask for each month by default, compared with this
 * month's income, and a bar splitting it by set. Picking a set in the
 * legend shows only that set below.
 */
export function EnvelopesSummary({
  sets,
  incomeMinor,
  selectedSetId,
  onSelectSet,
  onClearSet,
}: {
  sets: EnvelopeSetWithEnvelopes[];
  /** This month's income; undefined while loading. */
  incomeMinor: number | undefined;
  selectedSetId: string | null;
  onSelectSet: (id: string) => void;
  onClearSet: () => void;
}) {
  const groups = sets.map((set, index) => {
    const active = set.envelopes.filter((envelope) => !envelope.isArchived);
    return {
      id: set.id,
      name: set.name,
      color: summaryColor(index),
      total: setDefaultTotal(set),
      active: active.length,
      goals: active.filter((envelope) => envelope.isGoal).length,
      archived: set.envelopes.length - active.length,
    };
  });
  const selected = groups.find((group) => group.id === selectedSetId);
  const shown = selected ? [selected] : groups;
  const total = shown.reduce((sum, group) => sum + group.total, 0);
  const allTotal = groups.reduce((sum, group) => sum + group.total, 0);
  const count = (key: 'active' | 'goals' | 'archived') =>
    shown.reduce((sum, group) => sum + group[key], 0);
  const share = (minor: number) => percentOf(minor, allTotal);

  const pill = incomePill(total, incomeMinor);
  const stats = [
    { label: 'Envelopes', value: count('active') },
    { label: 'Goals', value: count('goals') },
    { label: 'Archived', value: count('archived') },
  ];

  return (
    <SummaryCard onClear={selectedSetId ? onClearSet : undefined}>
      <SummaryHeadline
        label={
          <>
            {selected ? selected.name : 'Monthly defaults'} · filled each month
          </>
        }
        minor={total}
        onClear={selected ? onClearSet : undefined}
        pill={
          pill ? (
            <SummaryPill tone={pill.over ? 'negative' : 'positive'}>
              {pill.text}
            </SummaryPill>
          ) : undefined
        }
      >
        <dl className="grid grid-cols-3 gap-x-6 lg:flex lg:gap-8">
          {stats.map((stat) => (
            <div key={stat.label} className="space-y-0.5">
              <dt className="text-xs text-muted-foreground">{stat.label}</dt>
              <dd className="text-sm font-medium tabular-nums">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </SummaryHeadline>

      {groups.length > 0 && allTotal > 0 && (
        <div className="space-y-3">
          <SummaryBar
            ariaLabel={groups
              .map(
                (group) => `${group.name} ${formatPercent(share(group.total))}`,
              )
              .join(', ')}
            segments={groups.map((group) => ({
              key: group.id,
              color: group.color,
              percent: share(group.total),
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
                      amount={formatCurrency(group.total)}
                      detail={formatPercent(share(group.total))}
                    />
                  </SummaryLegendButton>
                </li>
              );
            })}
          </SummaryLegend>
        </div>
      )}
    </SummaryCard>
  );
}

/** Pill comparing the defaults with this month's income; null without income. */
function incomePill(
  total: number,
  incomeMinor: number | undefined,
): { text: string; over: boolean } | null {
  if (!incomeMinor) return null;
  if (total > incomeMinor) {
    return {
      text: `${formatCurrency(total - incomeMinor)} more than this month's income`,
      over: true,
    };
  }
  return {
    text: `${formatPercent(percentOf(total, incomeMinor))} of this month's income`,
    over: false,
  };
}
