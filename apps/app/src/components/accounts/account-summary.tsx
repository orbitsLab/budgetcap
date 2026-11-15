import { Card, CardContent } from '@budgetcap/ui/components/card';
import type { ServerAccount } from '@/hooks/use-server-accounts';
import { formatCurrency } from '@/lib/currency';

export function AccountSummary({ accounts }: { accounts: ServerAccount[] }) {
  const total = accounts.reduce((sum, a) => sum + a.balanceInPaise, 0);
  const checking = accounts
    .filter((a) => a.type === 'CHECKING')
    .reduce((sum, a) => sum + a.balanceInPaise, 0);
  const savings = accounts
    .filter((a) => a.type === 'SAVINGS')
    .reduce((sum, a) => sum + a.balanceInPaise, 0);

  const items = [
    { label: 'Total balance', value: formatCurrency(total) },
    { label: 'Checking', value: formatCurrency(checking) },
    { label: 'Savings', value: formatCurrency(savings) },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {items.map((item) => (
        <Card
          key={item.label}
          className="bg-linear-to-t from-primary/5 to-card"
        >
          <CardContent className="py-4">
            <p className="text-xs text-muted-foreground">{item.label}</p>
            <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight">
              {item.value}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
