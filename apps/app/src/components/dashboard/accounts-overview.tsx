import { Button } from '@budgetcap/ui/components/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { ChevronRightIcon } from '@budgetcap/ui/icons';
import Link from 'next/link';
import type { ServerAccount } from '@/hooks/use-server-accounts';
import { formatCurrency } from '@/lib/currency';

export function AccountsOverview({
  accounts,
  isPending,
}: {
  accounts: ServerAccount[] | null | undefined;
  isPending: boolean;
}) {
  const total = (accounts ?? []).reduce(
    (sum, account) => sum + account.balanceInPaise,
    0,
  );

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base font-medium">Accounts</CardTitle>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-1 text-xs text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
          nativeButton={false}
          render={<Link href="/accounts" />}
        >
          View all
          <ChevronRightIcon className="size-3" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {isPending ? (
          <Skeleton className="h-40 w-full" />
        ) : accounts && accounts.length > 0 ? (
          <>
            <div>
              <p className="text-xs text-muted-foreground">Total balance</p>
              <p className="text-2xl font-semibold tabular-nums tracking-tight">
                {formatCurrency(total)}
              </p>
            </div>
            <ul className="divide-y">
              {accounts.slice(0, 4).map((account) => (
                <li
                  key={account.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <span className="truncate">{account.name}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {formatCurrency(account.balanceInPaise)}
                  </span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="py-6 text-center">
            <p className="text-sm text-muted-foreground">No accounts yet</p>
            <Button
              size="sm"
              variant="outline"
              className="mt-3 text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
              nativeButton={false}
              render={<Link href="/accounts" />}
            >
              Add account
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
