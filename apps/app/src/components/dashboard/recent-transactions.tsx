'use client';

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '@budgetcap/ui/components/avatar';
import { Badge } from '@budgetcap/ui/components/badge';
import { Button } from '@budgetcap/ui/components/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import {
  ArrowLeftRightIcon,
  ChevronRightIcon,
  MoreHorizontalIcon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import Link from 'next/link';
import { useMemo } from 'react';
import { useServerTransactions } from '@/hooks/use-server-transactions';
import { isDemoMode } from '@/lib/auth-client';
import { recentTransactions } from '@/lib/seed';

const categoryColors: Record<string, string> = {
  Entertainment:
    'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-400',
  Technology: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400',
  Income:
    'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400',
  Design: 'bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-400',
  'AI Tools':
    'bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-400',
  Productivity: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-400',
  General: 'bg-muted text-foreground',
  Transfer: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400',
};

export function RecentTransactions() {
  const isDemo = isDemoMode();
  const { data: serverTransactions } = useServerTransactions();

  const transactionsToDisplay = useMemo(() => {
    if (serverTransactions && serverTransactions.length > 0) {
      return serverTransactions.slice(0, 5).map((st) => ({
        id: st.id,
        merchant: st.payee || 'Transaction',
        transactionId: `TX_${st.id.slice(-6).toUpperCase()}`,
        amount:
          st.type === 'INCOME'
            ? st.amountInPaise / 100
            : -(st.amountInPaise / 100),
        date: new Date(st.date).toLocaleDateString('en-IN', {
          month: 'short',
          day: 'numeric',
        }),
        category:
          st.type === 'INCOME'
            ? 'Income'
            : st.type === 'TRANSFER'
              ? 'Transfer'
              : 'General',
        logo: '/logos/cash-app-com.png',
      }));
    }
    return isDemo ? recentTransactions : [];
  }, [serverTransactions, isDemo]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
        <CardTitle className="text-base font-semibold">
          Recent Transactions
        </CardTitle>
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1 text-xs"
          render={<Link href="/transfers" />}
        >
          See All
          <ChevronRightIcon className="size-3" />
        </Button>
      </CardHeader>
      <CardContent>
        {transactionsToDisplay.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center text-muted-foreground">
            <ArrowLeftRightIcon className="size-8 text-muted-foreground/40 mb-2" />
            <p className="text-sm font-semibold">
              No transactions recorded yet
            </p>
            <p className="text-xs text-muted-foreground mb-3">
              Log your first income or expense to track your budget
            </p>
            <Button
              size="sm"
              variant="outline"
              render={<Link href="/transfers" />}
            >
              Add Transaction
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[600px] space-y-1">
              {/* Header */}
              <div className="grid grid-cols-[1fr_140px_100px_120px_32px] gap-4 border-b pb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                <span>Merchant / Payee</span>
                <span className="hidden sm:inline">Transaction ID</span>
                <span className="text-right">Amount</span>
                <span className="hidden md:inline">Date</span>
                <span />
              </div>

              {/* Rows */}
              {transactionsToDisplay.map((tx) => (
                <div
                  key={tx.id}
                  className="group grid grid-cols-[1fr_140px_100px_120px_32px] items-center gap-4 rounded-lg py-2.5 transition-colors hover:bg-muted/50"
                >
                  {/* Merchant */}
                  <div className="flex items-center gap-3">
                    <Avatar className="size-9 rounded-lg after:rounded-lg">
                      <AvatarImage
                        src={tx.logo}
                        alt={tx.merchant}
                        className="rounded-lg object-contain"
                      />
                      <AvatarFallback className="rounded-lg text-xs font-medium">
                        {tx.merchant.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {tx.merchant}
                      </p>
                      <Badge
                        variant="secondary"
                        className={cn(
                          'mt-0.5 h-5 rounded-md px-1.5 text-[10px] font-medium',
                          categoryColors[tx.category] ??
                            'bg-muted text-foreground',
                        )}
                      >
                        {tx.category}
                      </Badge>
                    </div>
                  </div>

                  {/* Transaction ID */}
                  <span className="hidden font-mono text-xs text-muted-foreground sm:inline">
                    {tx.transactionId}
                  </span>

                  {/* Amount */}
                  <span
                    className={cn(
                      'text-right text-sm font-semibold tabular-nums',
                      tx.amount > 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-foreground',
                    )}
                  >
                    {tx.amount > 0 ? '+' : ''}
                    {!isDemo ? '₹' : '$'}
                    {Math.abs(tx.amount).toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                    })}
                  </span>

                  {/* Date */}
                  <span className="hidden text-xs text-muted-foreground md:inline">
                    {tx.date}
                  </span>

                  {/* Actions */}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <MoreHorizontalIcon className="size-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
