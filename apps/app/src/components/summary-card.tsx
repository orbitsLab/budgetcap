'use client';

import { Card, CardContent } from '@budgetcap/ui/components/card';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { cn } from '@budgetcap/ui/lib/utils';
import { CountingAmount } from '@/components/stat-card';
import {
  clearOnBackgroundClick,
  ShowAllButton,
} from '@/components/summary-filter-reset';

/** The theme's green at falling strength, one per segment. */
export const summaryColors = [
  'bg-primary',
  'bg-primary/60',
  'bg-primary/35',
  'bg-primary/20',
] as const;

/** Colour for the segment at `index`, reusing the last colour past the end. */
export function summaryColor(index: number) {
  return summaryColors[Math.min(index, summaryColors.length - 1)];
}

export type SummaryTone = 'positive' | 'negative' | 'neutral';

export const summaryToneClass: Record<SummaryTone, string> = {
  positive: 'bg-primary/10 text-accent-foreground',
  negative: 'bg-destructive/10 text-destructive',
  neutral: 'bg-muted text-muted-foreground',
};

/**
 * Summary card with the shared gradient. Passing `onClear` lets a click on
 * the background undo a legend filter.
 */
export function SummaryCard({
  onClear,
  children,
}: {
  onClear?: () => void;
  children: React.ReactNode;
}) {
  return (
    <Card
      className="bg-linear-to-br from-primary/8 via-card to-card"
      onClick={onClear ? clearOnBackgroundClick(onClear) : undefined}
    >
      <CardContent className="@container space-y-5">{children}</CardContent>
    </Card>
  );
}

/** Headline figure with its label, optional pill and optional stats beside it. */
export function SummaryHeadline({
  label,
  minor,
  negative = false,
  onClear,
  pill,
  children,
}: {
  label: React.ReactNode;
  minor: number;
  negative?: boolean;
  onClear?: () => void;
  pill?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
      <div className="space-y-2">
        <div className="space-y-1">
          <div className="flex min-h-6 items-center gap-3">
            <p className="text-xs text-muted-foreground">{label}</p>
            {onClear && <ShowAllButton onClick={onClear} />}
          </div>
          <p
            className={cn(
              'text-3xl font-semibold tabular-nums tracking-tight sm:text-4xl',
              negative && 'text-destructive',
            )}
          >
            <CountingAmount minor={minor} />
          </p>
        </div>
        {pill}
      </div>
      {children}
    </div>
  );
}

/** Rounded pill under a summary headline. */
export function SummaryPill({
  tone,
  className,
  children,
}: {
  tone: SummaryTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium tabular-nums',
        summaryToneClass[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Horizontal split bar; `dimmed` fades segments outside the picked filter. */
export function SummaryBar({
  ariaLabel,
  segments,
}: {
  ariaLabel: string;
  segments: {
    key: string;
    color: string;
    percent: number;
    dimmed?: boolean;
  }[];
}) {
  return (
    <div
      className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-muted"
      role="img"
      aria-label={ariaLabel}
    >
      {segments.map((segment) => (
        <span
          key={segment.key}
          className={cn(
            'h-full transition-[width,opacity] duration-500',
            segment.color,
            segment.dimmed && 'opacity-30',
          )}
          style={{ width: `${segment.percent}%` }}
        />
      ))}
    </div>
  );
}

/** Grid list under a summary bar, sized by the caller. */
export function SummaryLegend({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <ul className={cn('-mx-2 grid grid-cols-1 gap-x-4 gap-y-0.5', className)}>
      {children}
    </ul>
  );
}

/** One selectable legend entry; `aria-pressed` mirrors the picked filter. */
export function SummaryLegendButton({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
        selected && 'bg-muted/60',
      )}
    >
      {children}
    </button>
  );
}

/** Colour dot shown at the start of a legend entry. */
export function SummaryDot({ color }: { color: string }) {
  return (
    <span
      className={cn('size-2 shrink-0 rounded-full', color)}
      aria-hidden="true"
    />
  );
}

/** Leading mark, label, amount and detail for one legend entry. */
export function SummaryLegendRow({
  leading,
  label,
  amount,
  detail,
  detailClassName = 'w-9 text-right text-xs text-muted-foreground',
  muted = false,
}: {
  leading: React.ReactNode;
  label: React.ReactNode;
  amount: React.ReactNode;
  detail: React.ReactNode;
  detailClassName?: string;
  muted?: boolean;
}) {
  return (
    <>
      {leading}
      <span
        className={cn(
          'min-w-0 truncate text-sm',
          muted && 'text-muted-foreground',
        )}
      >
        {label}
      </span>
      <span className="ml-auto flex shrink-0 items-baseline gap-2 tabular-nums">
        <span className="text-sm font-medium">{amount}</span>
        <span className={detailClassName}>{detail}</span>
      </span>
    </>
  );
}

/**
 * Loading state shaped like a summary card: label, headline, pill, `stats`
 * figures on the right, the split bar and `legend` entries under it.
 */
export function SummaryCardSkeleton({
  stats = 3,
  legend = 3,
}: {
  stats?: number;
  legend?: number;
}) {
  return (
    <Card className="bg-linear-to-br from-primary/8 via-card to-card">
      <CardContent className="space-y-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-2">
            <div className="space-y-1">
              <div className="flex min-h-6 items-center">
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-9 w-56 sm:h-10" />
            </div>
            <Skeleton className="h-6 w-44 rounded-full" />
          </div>
          {stats > 0 && (
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4 lg:flex lg:gap-8">
              {Array.from({ length: stats }, (_, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: placeholders have no identity
                <div key={index} className="space-y-1.5">
                  <Skeleton className="h-3 w-14" />
                  <Skeleton className="h-4 w-20" />
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="space-y-3">
          <Skeleton className="h-2 w-full rounded-full" />
          <div className="grid grid-cols-1 gap-x-4 gap-y-0.5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: legend }, (_, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: placeholders have no identity
              <div key={index} className="flex items-center gap-2.5 py-2">
                <Skeleton className="size-2 rounded-full" />
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="ml-auto h-3.5 w-20" />
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
