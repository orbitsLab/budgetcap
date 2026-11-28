'use client';

import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { ChangePill } from '@/components/accounts/change-pill';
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
import type { ServerAccount } from '@/hooks/use-server-accounts';
import { accountTypes } from '@/lib/account-types';
import { formatCurrency } from '@/lib/currency';
import { formatPercent, percentOf } from '@/lib/percent';

/**
 * Total balance across accounts, how much it moved this month, and a bar
 * splitting it by account type. Picking a type in the legend shows that
 * type's balance and share in the headline and filters the accounts below.
 */
export function AccountSummary({
  accounts,
  monthChangeMinor,
  selectedType,
  onSelectType,
  onClearType,
}: {
  accounts: ServerAccount[];
  /** Net change across all accounts this month; undefined while loading. */
  monthChangeMinor: number | undefined;
  selectedType: ServerAccount['type'] | null;
  onSelectType: (type: ServerAccount['type']) => void;
  onClearType: () => void;
}) {
  const total = accounts.reduce(
    (sum, account) => sum + account.balanceMinor,
    0,
  );
  const groups = accountTypes
    .map((type, index) => {
      const members = accounts.filter((account) => account.type === type.value);
      return {
        ...type,
        color: summaryColor(index),
        count: members.length,
        balance: members.reduce(
          (sum, account) => sum + account.balanceMinor,
          0,
        ),
      };
    })
    .filter((group) => group.count > 0);
  const positiveTotal = groups.reduce(
    (sum, group) => sum + Math.max(group.balance, 0),
    0,
  );
  const share = (balance: number) =>
    percentOf(Math.max(balance, 0), positiveTotal);
  const selected = groups.find((group) => group.value === selectedType);
  const count = selected ? selected.count : accounts.length;
  const headline = selected ? selected.balance : total;

  return (
    <SummaryCard onClear={selectedType ? onClearType : undefined}>
      <SummaryHeadline
        label={
          <>
            {selected ? `${selected.label} balance` : 'Total balance'} · {count}{' '}
            {count === 1 ? 'account' : 'accounts'}
          </>
        }
        minor={headline}
        negative={headline < 0}
        onClear={selectedType ? onClearType : undefined}
        pill={
          selected ? (
            <SummaryPill tone="neutral">
              {formatPercent(share(selected.balance))} of total balance
            </SummaryPill>
          ) : monthChangeMinor === undefined ? (
            <Skeleton className="h-6 w-40 rounded-full" />
          ) : (
            <ChangePill minor={monthChangeMinor} />
          )
        }
      />

      {groups.length > 0 && (
        <div className="space-y-3">
          <SummaryBar
            ariaLabel={groups
              .map(
                (group) =>
                  `${group.label} ${formatPercent(share(group.balance))}`,
              )
              .join(', ')}
            segments={groups.map((group) => ({
              key: group.value,
              color: group.color,
              percent: share(group.balance),
              dimmed: Boolean(selectedType && selectedType !== group.value),
            }))}
          />

          <SummaryLegend className="xl:grid-cols-3">
            {groups.map((group) => {
              const Icon = group.icon;
              const isSelected = selectedType === group.value;
              return (
                <li key={group.value}>
                  <SummaryLegendButton
                    selected={isSelected}
                    onClick={() => onSelectType(group.value)}
                  >
                    <SummaryLegendRow
                      leading={
                        <>
                          <SummaryDot color={group.color} />
                          <Icon
                            className="size-3.5 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </>
                      }
                      label={group.label}
                      amount={formatCurrency(group.balance)}
                      detail={formatPercent(share(group.balance))}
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
