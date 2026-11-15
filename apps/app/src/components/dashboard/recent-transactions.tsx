'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { ChevronRightIcon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import Link from 'next/link';
import { useServerTransactions } from '@/hooks/use-server-transactions';
import { formatCurrency } from '@/lib/currency';

const typeLabel = {
  INCOME: 'Income',
  EXPENSE: 'Expense',
  TRANSFER: 'Transfer',
} as const;

export function RecentTransactions() {
  const { data: transactions, isPending } = useServerTransactions({
    limit: 6,
  });

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base font-medium">
          Recent transactions
        </CardTitle>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-1 text-xs text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
          nativeButton={false}
          render={<Link href="/transactions" />}
        >
          View all
          <ChevronRightIcon className="size-3" />
        </Button>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <Skeleton className="h-52 w-full" />
        ) : transactions && transactions.length > 0 ? (
          <ul className="divide-y">
            {transactions.map((transaction) => {
              const label =
                transaction.payee ??
                transaction.envelope?.name ??
                typeLabel[transaction.type];

              return (
                <li
                  key={transaction.id}
                  className="flex items-center justify-between gap-4 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{label}</p>
                    <p className="text-xs text-muted-foreground">
                      {typeLabel[transaction.type]} ·{' '}
                      {new Date(transaction.date).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                      })}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 text-sm font-medium tabular-nums',
                      transaction.type === 'INCOME' && 'text-accent-foreground',
                      transaction.type === 'EXPENSE' && 'text-destructive',
                    )}
                  >
                    {transaction.type === 'INCOME' ? '+' : ''}
                    {transaction.type === 'EXPENSE' ? '−' : ''}
                    {formatCurrency(transaction.amountInPaise)}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="py-8 text-center">
            <p className="text-sm text-muted-foreground">
              No transactions recorded yet.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="mt-3 text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
              nativeButton={false}
              render={<Link href="/transfers" />}
            >
              Log a transaction
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
