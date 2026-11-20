'use client';

import { Badge } from '@budgetcap/ui/components/badge';
import { Button } from '@budgetcap/ui/components/button';
import { Card } from '@budgetcap/ui/components/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@budgetcap/ui/components/dropdown-menu';
import { Progress } from '@budgetcap/ui/components/progress';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import {
  CalendarIcon,
  EllipsisIcon,
  PencilIcon,
  PlusIcon,
  TargetIcon,
  Trash2Icon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import Link from 'next/link';
import type { EnvelopeWithData } from '@/hooks/use-budget';
import { formatCurrency } from '@/lib/currency';
import { type GoalStatus, goalProgress } from '@/lib/goals';
import { formatPercent } from '@/lib/percent';
import { formatTransactionDate } from '@/lib/transactions';

export type GoalEnvelope = EnvelopeWithData & { setName: string };

/** Badge text and colour for each status; on track shows no badge. */
const statusBadge: Record<
  GoalStatus,
  { label: string; className: string } | null
> = {
  'on-track': null,
  behind: { label: 'Behind', className: 'bg-muted text-muted-foreground' },
  overdue: {
    label: 'Overdue',
    className: 'bg-destructive/10 text-destructive',
  },
  reached: {
    label: 'Reached',
    className: 'bg-primary/10 text-accent-foreground',
  },
};

/**
 * One savings goal: saved against the target, what is still to go, the
 * deadline, a plain-language forecast and the add-funds action. Edit and
 * delete sit in the card's menu.
 */
export function GoalCard({
  goal,
  onEdit,
  onDelete,
  onFund,
}: {
  goal: GoalEnvelope;
  onEdit: () => void;
  onDelete: () => void;
  onFund: () => void;
}) {
  const progress = goalProgress(goal);
  const badge = statusBadge[progress.status];
  const overdue = progress.status === 'overdue';
  const reached = progress.status === 'reached';

  return (
    <Card className="gap-0 p-0">
      <div className="flex items-center gap-3 px-5 pt-5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-accent-foreground ring-1 ring-primary/15">
          <TargetIcon className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-medium">
            <Link
              href={`/transactions?envelope=${goal.id}`}
              className="rounded-sm underline-offset-4 hover:text-accent-foreground hover:underline focus-visible:underline focus-visible:outline-none"
            >
              {goal.name}
            </Link>
          </h3>
          <p className="truncate text-xs text-muted-foreground">
            {goal.setName}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {badge && (
            <Badge variant="secondary" className={badge.className}>
              {badge.label}
            </Badge>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 text-muted-foreground"
                  aria-label={`Actions for ${goal.name}`}
                />
              }
            >
              <EllipsisIcon className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              <DropdownMenuItem onClick={onEdit}>
                <PencilIcon />
                Edit
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={onDelete}>
                <Trash2Icon />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="space-y-3 px-5 pt-5">
        <div className="flex items-end justify-between gap-3">
          <p className="min-w-0 tabular-nums">
            <span className="text-3xl font-semibold tracking-tight">
              {formatCurrency(progress.savedMinor)}
            </span>
            <span className="ml-1.5 text-sm text-muted-foreground">
              of {formatCurrency(progress.targetMinor)}
            </span>
          </p>
          <span className="shrink-0 pb-1 text-sm font-medium tabular-nums text-muted-foreground">
            {formatPercent(progress.percent)}
          </span>
        </div>
        <Progress
          value={progress.percent}
          aria-label={`${goal.name} progress`}
          className="[&_[data-slot=progress-track]]:h-1.5"
        />
      </div>

      <dl className="mx-5 mt-5 grid grid-cols-2 border-y border-border/60 py-3 text-sm">
        <div className="space-y-0.5">
          <dt className="text-xs text-muted-foreground">Still to go</dt>
          <dd className="font-medium tabular-nums">
            {formatCurrency(progress.remainingMinor)}
          </dd>
        </div>
        <div className="space-y-0.5 border-l border-border/60 pl-4">
          <dt className="text-xs text-muted-foreground">
            {overdue ? 'Was due' : 'Due'}
          </dt>
          <dd
            className={cn(
              'font-medium tabular-nums',
              overdue && 'text-destructive',
              !goal.goalDeadline && 'font-normal text-muted-foreground',
            )}
          >
            {goal.goalDeadline
              ? formatTransactionDate(goal.goalDeadline, true)
              : 'No date'}
          </dd>
        </div>
      </dl>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <p
          className={cn(
            'flex gap-2 text-xs text-pretty text-muted-foreground',
            progress.forecast?.warning && 'text-foreground',
          )}
        >
          <CalendarIcon
            className="mt-px size-3.5 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span>
            {reached
              ? 'Target reached. Spend it or raise the target.'
              : (progress.forecast?.message ??
                'Set a target to track this goal.')}
            {overdue && (
              <>
                {' '}
                <button
                  type="button"
                  onClick={onEdit}
                  className="font-medium text-accent-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
                >
                  Move the deadline
                </button>
              </>
            )}
          </span>
        </p>
        <Button
          variant="outline"
          size="sm"
          className="w-full text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
          onClick={onFund}
        >
          <PlusIcon className="size-3.5" />
          Add funds
        </Button>
      </div>
    </Card>
  );
}

/** Loading state shaped like a goal card. */
export function GoalCardSkeleton() {
  return (
    <Card className="gap-0 p-0" aria-hidden="true">
      <div className="flex items-center gap-3 px-5 pt-5">
        <Skeleton className="size-9 shrink-0 rounded-lg" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
        <Skeleton className="size-8 rounded-md" />
      </div>
      <div className="space-y-3 px-5 pt-5">
        <div className="flex items-end justify-between">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-4 w-8" />
        </div>
        <Skeleton className="h-1.5 w-full rounded-full" />
      </div>
      <div className="mx-5 mt-5 grid grid-cols-2 border-y border-border/60 py-3">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-4 w-24" />
        </div>
        <div className="space-y-1.5 border-l border-border/60 pl-4">
          <Skeleton className="h-3 w-10" />
          <Skeleton className="h-4 w-24" />
        </div>
      </div>
      <div className="space-y-4 p-5">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-8 w-full" />
      </div>
    </Card>
  );
}
