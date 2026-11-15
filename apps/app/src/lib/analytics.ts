import type { ReportTransaction } from '@/hooks/use-server-reports';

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
      label: date.toLocaleDateString('en-IN', { month: 'short' }),
      income: 0,
      spending: 0,
    };
  });

  const byKey = new Map(months.map((month) => [month.key, month]));

  for (const transaction of transactions) {
    const month = byKey.get(transaction.date.slice(0, 7));
    if (!month) continue;

    if (transaction.type === 'INCOME') {
      month.income += transaction.amountInPaise;
    } else if (transaction.type === 'EXPENSE') {
      month.spending += transaction.amountInPaise;
    }
  }

  return months;
}

/**
 * Format a month number and year as the `YYYY-MM` key used by transaction dates.
 */
export function monthKey(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`;
}
