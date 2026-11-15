import { Card, CardContent } from '@budgetcap/ui/components/card';
import { cn } from '@budgetcap/ui/lib/utils';
import type { ServerTransaction } from '@/hooks/use-server-transactions';
import { formatCurrency } from '@/lib/currency';

export function TransactionSummary({
  transactions,
}: {
  transactions: ServerTransaction[];
}) {
  const income = transactions
    .filter((transaction) => transaction.type === 'INCOME')
    .reduce((sum, transaction) => sum + transaction.amountInPaise, 0);
  const spending = transactions
    .filter((transaction) => transaction.type === 'EXPENSE')
    .reduce((sum, transaction) => sum + transaction.amountInPaise, 0);

  const items = [
    { label: 'Income', value: income },
    { label: 'Spending', value: spending },
    { label: 'Net', value: income - spending },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {items.map((item) => (
        <Card
          key={item.label}
          className="bg-linear-to-t from-primary/5 to-card"
        >
          <CardContent className="py-4">
            <p className="text-xs text-muted-foreground">{item.label}</p>
            <p
              className={cn(
                'mt-1 text-xl font-semibold tabular-nums tracking-tight',
                item.label === 'Net' && item.value < 0 && 'text-destructive',
              )}
            >
              {formatCurrency(item.value)}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
