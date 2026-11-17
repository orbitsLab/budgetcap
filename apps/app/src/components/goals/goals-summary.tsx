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
} from '@/components/summary-card';
import { formatCurrency } from '@/lib/currency';
import { type GoalProgress, type GoalStatus, goalProgress } from '@/lib/goals';
import { formatPercent, percentOf } from '@/lib/percent';
import type { GoalEnvelope } from './goal-card';

/** Legend entries in display order, with the bar colour for each. */
export const goalStatuses: {
  status: GoalStatus;
  label: string;
  color: string;
}[] = [
  { status: 'on-track', label: 'On track', color: 'bg-primary' },
  { status: 'behind', label: 'Behind', color: 'bg-destructive/35' },
  { status: 'overdue', label: 'Overdue', color: 'bg-destructive/70' },
  { status: 'reached', label: 'Reached', color: 'bg-primary/70' },
];

/**
 * Everything saved toward goals against the combined target, with a bar
 * split by goal status. Picking a status in the legend shows only those
 * goals below.
 */
export function GoalsSummary({
  goals,
  selectedStatus,
  onSelectStatus,
  onClearStatus,
}: {
  goals: GoalEnvelope[];
  selectedStatus: GoalStatus | null;
  onSelectStatus: (status: GoalStatus) => void;
  onClearStatus: () => void;
}) {
  const progress = goals.map((goal) => goalProgress(goal));
  const sum = (
    items: GoalProgress[],
    key: 'savedPaise' | 'targetPaise' | 'remainingPaise',
  ) => items.reduce((total, item) => total + item[key], 0);

  const groups = goalStatuses
    .map((entry) => {
      const members = progress.filter((item) => item.status === entry.status);
      return {
        ...entry,
        count: members.length,
        saved: sum(members, 'savedPaise'),
        target: sum(members, 'targetPaise'),
        remaining: sum(members, 'remainingPaise'),
      };
    })
    .filter((group) => group.count > 0);
  const selected = groups.find((group) => group.status === selectedStatus);

  const saved = selected ? selected.saved : sum(progress, 'savedPaise');
  const target = selected ? selected.target : sum(progress, 'targetPaise');
  // Summed per goal, so money saved past one target does not count toward another.
  const remaining = selected
    ? selected.remaining
    : sum(progress, 'remainingPaise');
  const count = selected ? selected.count : goals.length;
  // Share of the combined target covered, ignoring money past each goal's own target.
  const percent = percentOf(target - remaining, target);
  const addedThisMonth = goals
    .filter(
      (_, index) => !selected || progress[index].status === selected.status,
    )
    .reduce((total, goal) => total + goal.allocatedPaise, 0);

  // Bar base: the combined target of every goal.
  const allTarget = sum(progress, 'targetPaise');
  const share = (paise: number) => Math.min(percentOf(paise, allTarget), 100);

  const stats = [
    { label: 'Target', paise: target },
    { label: 'Still to go', paise: remaining },
    { label: 'Added this month', paise: addedThisMonth },
  ];

  return (
    <SummaryCard onClear={selectedStatus ? onClearStatus : undefined}>
      <SummaryHeadline
        label={
          <>
            {selected ? `${selected.label} · saved` : 'Saved toward goals'} ·{' '}
            {count} {count === 1 ? 'goal' : 'goals'}
          </>
        }
        paise={saved}
        onClear={selected ? onClearStatus : undefined}
        pill={
          <SummaryPill tone={saved > 0 ? 'positive' : 'neutral'}>
            {remaining === 0 && target > 0
              ? 'Every target reached'
              : saved > 0
                ? `${formatPercent(percent)} of ${formatCurrency(target)} saved`
                : 'Nothing saved yet'}
          </SummaryPill>
        }
      >
        <dl className="grid grid-cols-3 gap-x-6 gap-y-3 lg:flex lg:gap-8">
          {stats.map((stat) => (
            <div key={stat.label} className="space-y-0.5">
              <dt className="text-xs text-muted-foreground">{stat.label}</dt>
              <dd className="text-sm font-medium tabular-nums">
                {formatCurrency(stat.paise)}
              </dd>
            </div>
          ))}
        </dl>
      </SummaryHeadline>

      {groups.length > 0 && allTarget > 0 && (
        <div className="space-y-3">
          <SummaryBar
            ariaLabel={`${formatPercent(share(sum(progress, 'savedPaise')))} of all targets saved`}
            segments={groups.map((group) => ({
              key: group.status,
              color: group.color,
              percent: share(group.saved),
              dimmed: Boolean(
                selectedStatus && selectedStatus !== group.status,
              ),
            }))}
          />

          <SummaryLegend className="sm:grid-cols-2 lg:grid-cols-4">
            {groups.map((group) => {
              const isSelected = selectedStatus === group.status;
              return (
                <li key={group.status}>
                  <SummaryLegendButton
                    selected={isSelected}
                    onClick={() => onSelectStatus(group.status)}
                  >
                    <SummaryLegendRow
                      leading={<SummaryDot color={group.color} />}
                      label={group.label}
                      amount={`${formatCurrency(group.saved)} saved`}
                      detail={`${group.count} ${
                        group.count === 1 ? 'goal' : 'goals'
                      }`}
                      detailClassName="text-xs text-muted-foreground"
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
