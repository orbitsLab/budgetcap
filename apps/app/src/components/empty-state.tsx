'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  ArrowLeftRightIcon,
  ChartAreaIcon,
  CoinsIcon,
  CreditCardIcon,
  InboxIcon,
  SearchIcon,
  WalletIcon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';

type EmptyStateVariant =
  | 'accounts'
  | 'cards'
  | 'transactions'
  | 'transfers'
  | 'analytics'
  | 'budgets'
  | 'search'
  | 'filter'
  | 'generic';

type EmptyStateProps = {
  variant?: EmptyStateVariant;
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
};

const variantConfig: Record<
  EmptyStateVariant,
  { icon: React.ComponentType<{ className?: string }>; title: string }
> = {
  accounts: { icon: WalletIcon, title: 'No accounts yet' },
  cards: { icon: CreditCardIcon, title: 'No credit cards yet' },
  transactions: { icon: ArrowLeftRightIcon, title: 'No transactions yet' },
  transfers: { icon: ArrowLeftRightIcon, title: 'No transfers yet' },
  analytics: { icon: ChartAreaIcon, title: 'Not enough data' },
  budgets: { icon: CoinsIcon, title: 'No envelopes yet' },
  search: { icon: SearchIcon, title: 'No results found' },
  filter: { icon: SearchIcon, title: 'No matching results' },
  generic: { icon: InboxIcon, title: 'Nothing here yet' },
};

export function EmptyState({
  variant = 'generic',
  title,
  description,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  const config = variantConfig[variant];
  const Icon = config.icon;

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 py-12 text-center',
        className,
      )}
    >
      <div className="flex size-10 items-center justify-center rounded-full bg-primary/10">
        <Icon className="size-5 text-accent-foreground" />
      </div>
      <p className="text-sm font-medium">{title ?? config.title}</p>
      {description && (
        <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
      )}
      {actionLabel && onAction && (
        <Button
          size="sm"
          variant="outline"
          onClick={onAction}
          className="mt-2 text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
        >
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
