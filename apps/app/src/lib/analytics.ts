import type {
  ReportsPayload,
  ReportTransaction,
} from '@/hooks/use-server-reports';
import { getLocale } from '@/lib/currency';

export interface MonthlyCashFlow {
  key: string;
  label: string;
  income: number;
  spending: number;
}

/**
 * Build income and spending totals for the last `count` months.
 */
export function buildMonthlyCashFlow(
  transactions: ReportTransaction[],
  count = 6,
): MonthlyCashFlow[] {
  const months = Array.from({ length: count }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - (count - 1 - index));
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: date.toLocaleDateString(getLocale(), { month: 'short' }),
      income: 0,
      spending: 0,
    };
  });

  const byKey = new Map(months.map((month) => [month.key, month]));

  for (const transaction of transactions) {
    const month = byKey.get(transaction.date.slice(0, 7));
    if (!month) continue;

    const totals = sumIncomeAndSpending([transaction]);
    month.income += totals.income;
    month.spending += totals.spending;
  }

  return months;
}

/**
 * Total income and expense amounts in minor units; transfers count toward neither.
 */
export function sumIncomeAndSpending(
  transactions: Pick<ReportTransaction, 'type' | 'amountMinor'>[],
): { income: number; spending: number } {
  let income = 0;
  let spending = 0;
  for (const transaction of transactions) {
    if (transaction.type === 'INCOME') income += transaction.amountMinor;
    else if (transaction.type === 'EXPENSE')
      spending += transaction.amountMinor;
  }
  return { income, spending };
}

/**
 * Expense totals in minor units per envelope id for one `YYYY-MM` month;
 * uncategorised expenses are keyed by `null`.
 */
export function spendingByEnvelope(
  transactions: ReportTransaction[],
  month: string,
): Map<string | null, number> {
  const totals = new Map<string | null, number>();
  for (const transaction of transactions) {
    if (
      transaction.type !== 'EXPENSE' ||
      transaction.date.slice(0, 7) !== month
    ) {
      continue;
    }
    const key = transaction.envelopeId;
    totals.set(key, (totals.get(key) ?? 0) + transaction.amountMinor);
  }
  return totals;
}

/** Envelope names by id across every set in a reports payload. */
export function envelopeNames(
  reports: Pick<ReportsPayload, 'envelopeSets'> | null | undefined,
): Map<string, string> {
  const names = new Map<string, string>();
  for (const set of reports?.envelopeSets ?? []) {
    for (const envelope of set.envelopes) {
      names.set(envelope.id, envelope.name);
    }
  }
  return names;
}

/** Display name for an envelope id from {@link envelopeNames}. */
export function envelopeLabel(
  names: Map<string, string>,
  id: string | null,
): string {
  return id ? (names.get(id) ?? 'Uncategorised') : 'Uncategorised';
}
