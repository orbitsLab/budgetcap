'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { cn } from '@budgetcap/ui/lib/utils';
import { formatCurrency } from '@/lib/currency';

export interface BalanceItem {
  id: string;
  name: string;
  balanceMinor: number;
  /** Share of the envelope used this month, 0–100; omitted for accounts. */
  usedPercent?: number;
}

/**
 * Side list of envelopes or accounts with their balances. Choosing a row
 * calls `onPick`; rows in `selectedIds` are highlighted.
 */
export function BalanceList({
  title,
  description,
  items,
  selectedIds = [],
  onPick,
}: {
  title: string;
  description: string;
  items: BalanceItem[];
  selectedIds?: string[];
  onPick: (id: string) => void;
}) {
  const total = items.reduce((sum, item) => sum + item.balanceMinor, 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-baseline justify-between gap-3">
          <CardTitle className="text-base font-medium">{title}</CardTitle>
          <span className="text-sm font-medium tabular-nums">
            {formatCurrency(total)}
          </span>
        </div>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Nothing here yet.
          </p>
        ) : (
          <ul className="-mx-2 max-h-[420px] space-y-0.5 overflow-y-auto px-2">
            {items.map((item) => {
              const selected = selectedIds.includes(item.id);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onPick(item.id)}
                    className={cn(
                      '-mx-2 flex w-[calc(100%+1rem)] flex-col gap-1.5 rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50',
                      selected &&
                        'bg-primary/10 ring-1 ring-primary/30 ring-inset',
                    )}
                  >
                    <span className="flex w-full items-center justify-between gap-3">
                      <span className="min-w-0 truncate">{item.name}</span>
                      <span
                        className={cn(
                          'shrink-0 font-medium tabular-nums',
                          item.balanceMinor === 0 && 'text-muted-foreground',
                          item.balanceMinor < 0 && 'text-destructive',
                        )}
                      >
                        {formatCurrency(item.balanceMinor)}
                      </span>
                    </span>
                    {item.usedPercent !== undefined && (
                      <span
                        className="h-1 w-full overflow-hidden rounded-full bg-muted"
                        aria-hidden="true"
                      >
                        <span
                          className={cn(
                            'block h-full rounded-full',
                            item.balanceMinor < 0
                              ? 'bg-destructive'
                              : 'bg-primary/60',
                          )}
                          style={{ width: `${item.usedPercent}%` }}
                        />
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
