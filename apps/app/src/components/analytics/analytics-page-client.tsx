'use client';

import { useMemo, useState } from 'react';
import { AnalyticsSummary } from '@/components/analytics/analytics-summary';
import {
  type CompareOption,
  MonthComparison,
} from '@/components/analytics/month-comparison';
import { RecurringCharges } from '@/components/analytics/recurring-charges';
import { SpendingByEnvelope } from '@/components/analytics/spending-by-envelope';
import { SpendingHeatmap } from '@/components/analytics/spending-heatmap';
import { TopPayees } from '@/components/analytics/top-payees';
import { ErrorState } from '@/components/error-state';
import { MonthPicker } from '@/components/month-picker';
import { PageHeader } from '@/components/page-header';
import { useMonthParam } from '@/hooks/use-month-param';
import {
  type ReportTransaction,
  useServerReports,
} from '@/hooks/use-server-reports';
import { useServerTransactions } from '@/hooks/use-server-transactions';
import { sumIncomeAndSpending } from '@/lib/analytics';
import {
  currentMonthKey,
  formatMonthKey,
  isMonthKey,
  type MonthKey,
  shiftMonthKey,
} from '@/lib/dates';

/** Income, spending and net in minor units for one `YYYY-MM` month. */
function monthTotals(transactions: ReportTransaction[], month: MonthKey) {
  const { income, spending } = sumIncomeAndSpending(
    transactions.filter((transaction) => transaction.date.startsWith(month)),
  );
  return { income, spending, net: income - spending };
}

/**
 * The month a compare choice points at: `previous`, `year` (a year earlier)
 * or an explicit `YYYY-MM`.
 */
function resolveCompareMonth(choice: string, month: MonthKey): MonthKey {
  if (choice === 'year') return shiftMonthKey(month, -12);
  if (choice !== 'previous' && isMonthKey(choice)) return choice;
  return shiftMonthKey(month, -1);
}

export function AnalyticsPageClient() {
  const [month, setMonth] = useMonthParam();
  const [compareChoice, setCompareChoice] = useState('previous');

  // The reports payload holds all-time data; months are filtered here.
  const reportsQuery = useServerReports();
  const transactionsQuery = useServerTransactions();
  const transactions = useMemo(
    () => reportsQuery.data?.transactions ?? [],
    [reportsQuery.data],
  );

  const activeMonths = useMemo(
    () =>
      new Set(transactions.map((transaction) => transaction.date.slice(0, 7))),
    [transactions],
  );

  const previousMonth = shiftMonthKey(month, -1);
  const lastYearMonth = shiftMonthKey(month, -12);
  const compareMonth = resolveCompareMonth(compareChoice, month);

  const compareOptions = useMemo<CompareOption[]>(() => {
    const others = Array.from(activeMonths)
      .filter(
        (key): key is MonthKey =>
          isMonthKey(key) &&
          key !== month &&
          key !== previousMonth &&
          key !== lastYearMonth,
      )
      .sort()
      .reverse()
      .map((key) => ({ value: key, label: formatMonthKey(key) }));
    return [
      {
        value: 'previous',
        label: `Previous month (${formatMonthKey(previousMonth, 'short')})`,
      },
      {
        value: 'year',
        label: `A year earlier (${formatMonthKey(lastYearMonth, 'short')})`,
      },
      ...others,
    ];
  }, [activeMonths, month, previousMonth, lastYearMonth]);

  const current = useMemo(
    () => monthTotals(transactions, month),
    [transactions, month],
  );
  const compared = useMemo(
    () => monthTotals(transactions, compareMonth),
    [transactions, compareMonth],
  );
  const compareLabel = formatMonthKey(
    compareMonth,
    compareMonth.slice(0, 4) === month.slice(0, 4) ? 'month' : 'short',
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Analytics"
        description={`Where the money went in ${formatMonthKey(month)}.`}
        actions={
          <MonthPicker
            value={month}
            onChange={(value) => value !== 'all' && setMonth(value)}
            max={currentMonthKey()}
            activeMonths={activeMonths}
          />
        }
      />

      {reportsQuery.isError && (
        <ErrorState
          message="Analytics could not be loaded."
          onRetry={() => reportsQuery.refetch()}
        />
      )}

      {!reportsQuery.isError && (
        <AnalyticsSummary
          monthLabel={formatMonthKey(month)}
          compareLabel={compareLabel}
          current={current}
          compared={compared}
          isPending={reportsQuery.isPending}
        />
      )}

      {!reportsQuery.isError && (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="min-w-0 lg:col-span-2">
              <MonthComparison
                reports={reportsQuery.data}
                month={month}
                compareMonth={compareMonth}
                compareValue={compareChoice}
                compareOptions={compareOptions}
                onCompareChange={setCompareChoice}
                isPending={reportsQuery.isPending}
              />
            </div>
            <SpendingByEnvelope
              reports={reportsQuery.data}
              month={month}
              isPending={reportsQuery.isPending}
            />
          </div>

          <SpendingHeatmap
            reports={reportsQuery.data}
            selectedMonth={month}
            onSelectMonth={setMonth}
            isPending={reportsQuery.isPending}
          />

          <div className="grid gap-4 lg:grid-cols-2">
            <TopPayees
              reports={reportsQuery.data}
              month={month}
              isPending={reportsQuery.isPending}
            />
            <RecurringCharges
              transactions={transactionsQuery.data}
              monthlyIncomeMinor={current.income}
              isPending={transactionsQuery.isPending}
            />
          </div>
        </>
      )}
    </div>
  );
}
