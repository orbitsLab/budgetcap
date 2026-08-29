import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { Progress } from '@budgetcap/ui/components/progress';
import { ShieldCheckIcon } from '@budgetcap/ui/icons';
import { spendingLimit } from '@/lib/seed';

export function SpendingLimit() {
  const percentUsed = Math.round(
    (spendingLimit.spent / spendingLimit.budget) * 100,
  );

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-base font-semibold">
          Monthly Spending Limit
        </CardTitle>
        <div className="flex size-8 items-center justify-center rounded-lg bg-muted">
          <ShieldCheckIcon className="size-4 text-muted-foreground" />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="text-xs text-muted-foreground">Budget</p>
          <p className="text-2xl font-bold tabular-nums tracking-tight">
            ${spendingLimit.budget.toLocaleString('en-US')}{' '}
            <span className="text-sm font-normal text-muted-foreground">
              {spendingLimit.currency}
            </span>
          </p>
        </div>

        <Progress value={percentUsed} className="h-2" />

        <div className="flex items-center justify-between text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Spend</p>
            <p className="font-semibold tabular-nums">
              ${spendingLimit.spent.toLocaleString('en-US')}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Remaining</p>
            <p className="font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
              ${spendingLimit.remaining.toLocaleString('en-US')}
            </p>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          {spendingLimit.periodStart} - {spendingLimit.periodEnd}
        </p>
      </CardContent>
    </Card>
  );
}
