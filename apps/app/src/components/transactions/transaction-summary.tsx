'use client';

import {
  ArrowDownRightIcon,
  ArrowLeftRightIcon,
  ArrowUpRightIcon,
} from '@budgetcap/ui/icons';
import {
  SummaryBar,
  SummaryCard,
  SummaryDot,
  SummaryHeadline,
  SummaryLegend,
  SummaryLegendButton,
  SummaryLegendRow,
  SummaryPill,
  type SummaryTone,
} from '@/components/summary-card';
import type { ServerTransaction } from '@/hooks/use-server-transactions';
import { formatCurrency } from '@/lib/currency';
import { formatPercent, percentOf } from '@/lib/percent';

type TransactionType = ServerTransaction['type'];

const legend: {
  type: TransactionType;
  label: string;
  dot: string;
  noun: [string, string];
}[] = [
  {
    type: 'INCOME',
    label: 'Income',
    dot: 'bg-primary',
    noun: ['payment', 'payments'],
  },
  {
    type: 'EXPENSE',
    label: 'Spending',
    dot: 'bg-destructive/70',
    noun: ['expense', 'expenses'],
  },
  {
    type: 'TRANSFER',
    label: 'Transfers',
    dot: 'bg-muted-foreground/40',
    noun: ['transfer', 'transfers'],
  },
];

/**
 * The pill under the headline: how much of income was kept, or for a picked
 * type, its average and (for spending) its share of income. Null when there
 * is nothing to say.
 */
function summaryPill(
  selectedType: TransactionType | null,
  totals: Record<TransactionType, number>,
  counts: Record<TransactionType, number>,
): { tone: SummaryTone; icon: typeof ArrowUpRightIcon; text: string } | null {
  const income = totals.INCOME;
  const percentOfIncome = (paise: number) =>
    formatPercent(percentOf(paise, income));
  const average = (type: TransactionType) =>
    formatCurrency(Math.round(totals[type] / counts[type]));

  if (selectedType === null) {
    const net = income - totals.EXPENSE;
    if (income === 0 && net === 0) return null;
    return net >= 0
      ? {
          tone: 'positive',
          icon: ArrowUpRightIcon,
          text: `Kept ${percentOfIncome(net)} of income`,
        }
      : {
          tone: 'negative',
          icon: ArrowDownRightIcon,
          text: `${formatCurrency(-net)} more out than in`,
        };
  }
  if (counts[selectedType] === 0) return null;
  if (selectedType === 'INCOME') {
    return {
      tone: 'positive',
      icon: ArrowUpRightIcon,
      text: `Avg ${average('INCOME')} per payment`,
    };
  }
  if (selectedType === 'EXPENSE') {
    return {
      tone: 'negative',
      icon: ArrowDownRightIcon,
      text:
        income > 0
          ? `${percentOfIncome(totals.EXPENSE)} of income · avg ${average('EXPENSE')}`
          : `Avg ${average('EXPENSE')} per expense`,
    };
  }
  return {
    tone: 'neutral',
    icon: ArrowLeftRightIcon,
    text: `Avg ${average('TRANSFER')} · net unchanged`,
  };
}

/**
 * Net for `transactions` (or the picked type's total) with a pill that puts
 * it in context, a bar splitting money in against money out, and totals per
 * type. `transactions` should ignore the type filter so every legend total
 * stays visible; picking a type highlights it and filters the list.
 * `period` names what the figures cover, such as `November 2026`.
 */
export function TransactionSummary({
  transactions,
  period,
  selectedType,
  onSelectType,
  onClearType,
}: {
  transactions: ServerTransaction[];
  period: string;
  selectedType: TransactionType | null;
  onSelectType: (type: TransactionType) => void;
  onClearType: () => void;
}) {
  const totals = { INCOME: 0, EXPENSE: 0, TRANSFER: 0 };
  const counts = { INCOME: 0, EXPENSE: 0, TRANSFER: 0 };
  for (const transaction of transactions) {
    totals[transaction.type] += transaction.amountInPaise;
    counts[transaction.type] += 1;
  }
  const net = totals.INCOME - totals.EXPENSE;
  const moved = totals.INCOME + totals.EXPENSE;
  const share = (paise: number) => percentOf(paise, moved);
  // With one type picked, its total leads instead of the net.
  const picked = legend.find((item) => item.type === selectedType);
  const headline = picked
    ? {
        label: picked.label,
        paise: totals[picked.type],
        count: counts[picked.type],
        negative: false,
      }
    : {
        label: 'Net',
        paise: net,
        count: transactions.length,
        negative: net < 0,
      };
  const pill = summaryPill(selectedType, totals, counts);

  return (
    <SummaryCard onClear={selectedType ? onClearType : undefined}>
      <SummaryHeadline
        label={`${headline.label} · ${period} · ${headline.count} ${
          headline.count === 1 ? 'transaction' : 'transactions'
        }`}
        paise={headline.paise}
        negative={headline.negative}
        onClear={selectedType ? onClearType : undefined}
        pill={
          pill && (
            <SummaryPill tone={pill.tone} className="gap-1">
              <pill.icon className="size-3.5" aria-hidden="true" />
              {pill.text}
            </SummaryPill>
          )
        }
      />

      <div className="space-y-3">
        <SummaryBar
          ariaLabel={`Income ${formatPercent(share(totals.INCOME))}, spending ${formatPercent(share(totals.EXPENSE))} of money moved`}
          segments={legend.slice(0, 2).map((item) => ({
            key: item.type,
            color: item.dot,
            percent: share(totals[item.type]),
            dimmed: Boolean(selectedType && selectedType !== item.type),
          }))}
        />

        <SummaryLegend className="sm:grid-cols-3">
          {legend.map((item) => {
            const isSelected = selectedType === item.type;
            const count = counts[item.type];
            return (
              <li key={item.type}>
                <SummaryLegendButton
                  selected={isSelected}
                  onClick={() => onSelectType(item.type)}
                >
                  <SummaryLegendRow
                    leading={
                      item.type === 'TRANSFER' ? (
                        <ArrowLeftRightIcon
                          className="size-3 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      ) : (
                        <SummaryDot color={item.dot} />
                      )
                    }
                    label={item.label}
                    amount={formatCurrency(totals[item.type])}
                    detail={`${count} ${count === 1 ? item.noun[0] : item.noun[1]}`}
                    detailClassName="text-xs text-muted-foreground"
                  />
                </SummaryLegendButton>
              </li>
            );
          })}
        </SummaryLegend>
      </div>
    </SummaryCard>
  );
}
