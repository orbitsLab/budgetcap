import { ArrowDownRightIcon, ArrowUpRightIcon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { formatCurrency } from '@/lib/currency';

/** This month's net change as a small pill: green up, red down, grey flat. */
export function ChangePill({ paise }: { paise: number }) {
  if (paise === 0) {
    return (
      <span className="inline-flex h-6 items-center rounded-full bg-muted px-2.5 text-xs text-muted-foreground">
        No change this month
      </span>
    );
  }

  const up = paise > 0;
  const Icon = up ? ArrowUpRightIcon : ArrowDownRightIcon;
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-medium tabular-nums',
        up
          ? 'bg-primary/10 text-accent-foreground'
          : 'bg-destructive/10 text-destructive',
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      <span className="sr-only">{up ? 'Up' : 'Down'}</span>
      {formatCurrency(Math.abs(paise))}
      <span className="font-normal opacity-80">this month</span>
    </span>
  );
}
