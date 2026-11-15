import { Card, CardContent } from '@budgetcap/ui/components/card';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import type { DashboardSummary } from '@/hooks/use-budget';
import { formatCurrency } from '@/lib/currency';

export function SummaryCards({
  summary,
  isPending,
}: {
  summary: DashboardSummary | null | undefined;
  isPending: boolean;
}) {
  const items = [
    { label: 'To budget', value: summary?.toBudgetPaise ?? 0 },
    { label: 'Available', value: summary?.availablePaise ?? 0 },
    { label: 'Income', value: summary?.totalIncomePaise ?? 0 },
    { label: 'Allocated', value: summary?.totalAllocatedPaise ?? 0 },
  ];

  if (isPending) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <Skeleton key={item.label} className="h-24 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <Card
          key={item.label}
          className="bg-linear-to-t from-primary/5 to-card"
        >
          <CardContent className="py-4">
            <p className="text-xs text-muted-foreground">{item.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">
              {formatCurrency(item.value)}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
