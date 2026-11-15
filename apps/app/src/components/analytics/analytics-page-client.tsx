'use client';

import { Card, CardContent } from '@budgetcap/ui/components/card';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { useMemo } from 'react';
import { MonthComparison } from '@/components/analytics/month-comparison';
import { RecurringCharges } from '@/components/analytics/recurring-charges';
import { SpendingByEnvelope } from '@/components/analytics/spending-by-envelope';
import { SpendingHeatmap } from '@/components/analytics/spending-heatmap';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { useServerReports } from '@/hooks/use-server-reports';
import { useServerTransactions } from '@/hooks/use-server-transactions';
import { monthKey } from '@/lib/analytics';
import { formatCurrency } from '@/lib/currency';

export function AnalyticsPageClient() {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const reportsQuery = useServerReports(month, year);
  const transactionsQuery = useServerTransactions({ limit: 200 });

  const summary = useMemo(() => {
    const key = monthKey(year, month);
    let income = 0;
    let spending = 0;

    for (const transaction of reportsQuery.data?.transactions ?? []) {
      if (transaction.date.slice(0, 7) !== key) continue;
      if (transaction.type === 'INCOME') income += transaction.amountInPaise;
      if (transaction.type === 'EXPENSE') {
        spending += transaction.amountInPaise;
      }
    }

    return { income, spending, net: income - spending };
  }, [reportsQuery.data, month, year]);

  const monthLabel = now.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const cards = [
    { label: 'Income', value: summary.income },
    { label: 'Spending', value: summary.spending },
    { label: 'Net', value: summary.net },
  ];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Analytics"
        description={`Where the money went in ${monthLabel}.`}
      />

      {reportsQuery.isError && (
        <ErrorState
          message="Analytics could not be loaded."
          onRetry={() => reportsQuery.refetch()}
        />
      )}

      {reportsQuery.isPending ? (
        <div className="grid gap-3 sm:grid-cols-3">
          {cards.map((card) => (
            <Skeleton key={card.label} className="h-24 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3">
          {cards.map((card) => (
            <Card
              key={card.label}
              className="bg-linear-to-t from-primary/5 to-card"
            >
              <CardContent className="py-4">
                <p className="text-xs text-muted-foreground">{card.label}</p>
                <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight">
                  {formatCurrency(card.value)}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <MonthComparison
            reports={reportsQuery.data}
            month={month}
            year={year}
            isPending={reportsQuery.isPending}
          />
        </div>
        <SpendingByEnvelope
          reports={reportsQuery.data}
          month={month}
          year={year}
          isPending={reportsQuery.isPending}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <SpendingHeatmap
            reports={reportsQuery.data}
            isPending={reportsQuery.isPending}
          />
        </div>
        <RecurringCharges
          transactions={transactionsQuery.data}
          isPending={transactionsQuery.isPending}
        />
      </div>
    </div>
  );
}
