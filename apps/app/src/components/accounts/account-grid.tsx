'use client';

import { Badge } from '@budgetcap/ui/components/badge';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { cn } from '@budgetcap/ui/lib/utils';
import type { ServerAccount } from '@/hooks/use-server-accounts';
import { formatCurrency } from '@/lib/currency';

const typeLabel: Record<ServerAccount['type'], string> = {
  CHECKING: 'Checking',
  SAVINGS: 'Savings',
  CASH: 'Cash',
};

export function AccountCard({ account }: { account: ServerAccount }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
        <div className="min-w-0 space-y-1">
          <CardTitle className="truncate text-base font-medium">
            {account.name}
          </CardTitle>
          <p className="text-xs text-muted-foreground">
            {typeLabel[account.type]}
          </p>
        </div>
        {account.isDefault && (
          <Badge
            variant="secondary"
            className="shrink-0 bg-primary/10 text-accent-foreground"
          >
            Default
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        <p
          className={cn(
            'text-2xl font-semibold tabular-nums tracking-tight',
            account.balanceInPaise < 0 && 'text-destructive',
          )}
        >
          {formatCurrency(account.balanceInPaise)}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Opening balance {formatCurrency(account.openingBalanceInPaise)}
        </p>
      </CardContent>
    </Card>
  );
}
