'use client';

import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { cn } from '@budgetcap/ui/lib/utils';
import Link from 'next/link';
import {
  CardFace,
  CardFaceSkeleton,
} from '@/components/credit-cards/card-face';
import type { ServerCreditCard } from '@/hooks/use-server-credit-cards';
import {
  cardUsage,
  HEALTHY_USAGE_PERCENT,
  usageBandStyle,
} from '@/lib/credit-cards';
import { formatCurrency } from '@/lib/currency';
import { formatPercent } from '@/lib/percent';

/**
 * Bar showing how much of a limit is used, split into coloured segments,
 * with a tick at the healthy 30% mark. `dimmed` fades a segment outside the
 * picked filter.
 */
export function UsageBar({
  segments,
  label,
}: {
  segments: {
    key: string;
    className: string;
    percent: number;
    dimmed?: boolean;
  }[];
  label: string;
}) {
  return (
    <div className="relative h-2" role="img" aria-label={label}>
      <div className="flex h-full gap-0.5 overflow-hidden rounded-full bg-muted">
        {segments.map((segment) => (
          <span
            key={segment.key}
            className={cn(
              'h-full shrink-0 transition-[width,opacity] duration-500 first:rounded-l-full last:rounded-r-full',
              segment.className,
              segment.dimmed && 'opacity-30',
            )}
            style={{ width: `${Math.min(segment.percent, 100)}%` }}
          />
        ))}
      </div>
      <span
        className="absolute -inset-y-1 w-px bg-foreground/40"
        style={{ left: `${HEALTHY_USAGE_PERCENT}%` }}
        aria-hidden="true"
      />
    </div>
  );
}

/**
 * One credit card in the grid, drawn like the real card, with how much of
 * its limit is used, drawn in grey when inactive. The whole tile opens the
 * card's own page.
 */
export function CreditCardTile({ card }: { card: ServerCreditCard }) {
  const usage = cardUsage(card);
  const style = usageBandStyle[usage.band];

  return (
    <Link
      href={`/app/cards/${card.id}`}
      className="group flex flex-col gap-3 rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      <CardFace
        card={card}
        className={cn(
          'transition-[translate,box-shadow] duration-300 ease-out group-hover:shadow-[0_20px_40px_-18px_rgb(0_0_0/0.6)] motion-safe:group-hover:-translate-y-1',
          !card.isActive && 'grayscale',
        )}
      />
      <div className="space-y-2 px-1">
        <div className="flex flex-col gap-0.5 text-xs tabular-nums">
          {!card.isActive && (
            <span className="font-medium text-muted-foreground">Inactive</span>
          )}
          <span className={cn('font-medium', style.text)}>
            {formatPercent(usage.percent)} used · {style.label}
          </span>
          <span className="text-muted-foreground">
            {formatCurrency(usage.availableMinor)} left of{' '}
            {formatCurrency(card.creditLimitMinor)}
          </span>
        </div>
        <UsageBar
          segments={[
            { key: card.id, className: style.bar, percent: usage.percent },
          ]}
          label={`${card.name} uses ${formatPercent(usage.percent)} of its limit`}
        />
      </div>
    </Link>
  );
}

/** Loading state shaped like a credit card tile. */
export function CreditCardTileSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      <CardFaceSkeleton />
      <div className="space-y-2 px-1">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-3 w-40" />
        </div>
        <Skeleton className="h-2 w-full rounded-full" />
      </div>
    </div>
  );
}
