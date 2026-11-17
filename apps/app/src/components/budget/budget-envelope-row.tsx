'use client';

import { Badge } from '@budgetcap/ui/components/badge';
import { Button } from '@budgetcap/ui/components/button';
import { NumberInput } from '@budgetcap/ui/components/number-input';
import { Progress } from '@budgetcap/ui/components/progress';
import { toast } from '@budgetcap/ui/components/toast';
import { PencilIcon, TargetIcon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import Link from 'next/link';
import { useState } from 'react';
import { type EnvelopeWithData, useUpdateAllocation } from '@/hooks/use-budget';
import { envelopeUsage } from '@/lib/budget';
import { formatCurrency, toPaise } from '@/lib/currency';
import { formatMonthKey, type MonthKey, parseMonthKey } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { formatPercent, percentOf } from '@/lib/percent';

/**
 * What the bar and the line under it measure: savings toward the target for
 * a goal envelope, otherwise money used against what funded it this month,
 * naming any balance carried in from earlier months.
 */
function rowProgress(envelope: EnvelopeWithData) {
  const target = envelope.goalAmountInPaise ?? 0;
  if (envelope.isGoal && target > 0) {
    const saved = Math.max(envelope.availablePaise, 0);
    const percent = Math.min(percentOf(saved, target), 100);
    return {
      percent,
      over: false,
      text: `${formatCurrency(saved)} saved of ${formatCurrency(target)} goal`,
    };
  }
  const usage = envelopeUsage(envelope);
  const rollover = envelope.rolloverPaise;
  const used = formatCurrency(usage.usedPaise);
  return {
    percent: usage.percent,
    over: usage.over,
    text:
      rollover < 0
        ? `${used} used · started ${formatCurrency(-rollover)} short from earlier months`
        : rollover > 0
          ? `${used} used of ${formatCurrency(usage.fundedPaise)}, incl. ${formatCurrency(rollover)} carried over`
          : `${used} used of ${formatCurrency(usage.fundedPaise)}`,
  };
}

/**
 * One envelope on the budget page: progress bar, an inline-editable
 * allocation, the amount left, last month's spending and, when overspent,
 * a cover action.
 */
export function BudgetEnvelopeRow({
  envelope,
  month,
  previousMonth,
  lastMonthSpentPaise,
  onCover,
}: {
  envelope: EnvelopeWithData;
  month: MonthKey;
  previousMonth: MonthKey;
  /** Last month's expenses; hidden when there were none. */
  lastMonthSpentPaise: number | undefined;
  onCover: () => void;
}) {
  const progress = rowProgress(envelope);
  const left = envelope.availablePaise;

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3.5 sm:grid-cols-[minmax(0,1fr)_9rem_9rem] sm:gap-x-6">
      <div className="col-span-2 min-w-0 space-y-2 sm:col-span-1">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href={`/transactions?envelope=${envelope.id}&month=${month}`}
            className="min-w-0 truncate text-sm font-medium underline-offset-4 hover:text-accent-foreground hover:underline focus-visible:underline focus-visible:outline-none"
            title={`See ${envelope.name} transactions in ${formatMonthKey(month)}`}
          >
            {envelope.name}
          </Link>
          <RowBadge envelope={envelope} />
          <span className="ml-auto shrink-0 text-xs tabular-nums text-muted-foreground">
            {formatPercent(progress.percent)}
          </span>
        </div>
        <Progress
          value={progress.percent}
          aria-label={`${envelope.name} ${envelope.isGoal ? 'saved' : 'used'}`}
          className={cn(
            progress.over &&
              '[&_[data-slot=progress-indicator]]:bg-destructive',
            !progress.over &&
              progress.percent >= 100 &&
              !envelope.isGoal &&
              '[&_[data-slot=progress-indicator]]:bg-primary/50',
          )}
        />
        <p className="flex flex-wrap gap-x-3 text-xs tabular-nums text-muted-foreground">
          <span>{progress.text}</span>
          {!!lastMonthSpentPaise && (
            <span>
              {formatMonthKey(previousMonth, 'month')}: spent{' '}
              {formatCurrency(lastMonthSpentPaise)}
            </span>
          )}
        </p>
      </div>

      <AllocationEditor envelope={envelope} month={month} />

      <div className="text-right">
        <p className="text-xs text-muted-foreground sm:sr-only">Left</p>
        <p
          className={cn(
            'text-sm font-medium tabular-nums',
            left === 0 && 'text-muted-foreground',
            left < 0 && 'text-destructive',
          )}
        >
          {formatCurrency(left)}
        </p>
        {left < 0 && (
          <Button
            variant="link"
            size="sm"
            className="h-auto p-0 text-xs text-destructive"
            onClick={onCover}
          >
            Cover it
          </Button>
        )}
      </div>
    </li>
  );
}

/** Small tag beside the name: archived, goal, overspent or spent in full. */
function RowBadge({ envelope }: { envelope: EnvelopeWithData }) {
  if (envelope.isArchived) {
    return (
      <Badge variant="secondary" className="shrink-0 text-muted-foreground">
        Archived
      </Badge>
    );
  }
  if (envelope.isGoal) {
    return (
      <Badge
        variant="secondary"
        className="shrink-0 gap-1 bg-primary/10 text-accent-foreground"
      >
        <TargetIcon className="size-3" />
        Goal
      </Badge>
    );
  }
  if (envelope.availablePaise < 0) {
    return (
      <Badge
        variant="secondary"
        className="shrink-0 bg-destructive/10 text-destructive"
      >
        Over by {formatCurrency(-envelope.availablePaise)}
      </Badge>
    );
  }
  if (envelope.availablePaise === 0 && envelope.spentPaise > 0) {
    return (
      <Badge variant="secondary" className="shrink-0 text-muted-foreground">
        Spent in full
      </Badge>
    );
  }
  return null;
}

/**
 * The month's allocation as a button; clicking turns it into an input that
 * saves on Enter or blur and cancels on Escape.
 */
function AllocationEditor({
  envelope,
  month,
}: {
  envelope: EnvelopeWithData;
  month: MonthKey;
}) {
  const updateAllocation = useUpdateAllocation();
  const [draft, setDraft] = useState<string | null>(null);
  const inputId = `allocation-${envelope.id}`;

  function save() {
    if (draft === null || updateAllocation.isPending) return;
    const amountInPaise = toPaise(draft);
    if (Number.isNaN(amountInPaise) || amountInPaise < 0) {
      toast.add({ title: 'Enter an amount of zero or more' });
      return;
    }
    if (amountInPaise === envelope.allocatedPaise) {
      setDraft(null);
      return;
    }

    const { year, month: monthNumber } = parseMonthKey(month);
    updateAllocation.mutate(
      {
        envelopeId: envelope.id,
        month: monthNumber,
        year,
        amountInPaise,
      },
      {
        onSuccess: () => {
          toast.add({
            title: 'Allocation updated',
            description: `${envelope.name} set to ${formatCurrency(amountInPaise)}.`,
          });
          setDraft(null);
        },
        onError: (error) =>
          toast.add({
            title: 'Could not update the allocation',
            description: errorMessage(error),
          }),
      },
    );
  }

  return (
    <div className="text-left sm:text-right">
      <label
        htmlFor={inputId}
        className="text-xs text-muted-foreground sm:sr-only"
      >
        Budgeted
      </label>
      {draft === null ? (
        <button
          id={inputId}
          type="button"
          onClick={() => setDraft(String(envelope.allocatedPaise / 100))}
          className="group flex items-center gap-1.5 rounded-md text-sm font-medium tabular-nums hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:ml-auto"
          aria-label={`Budgeted ${formatCurrency(envelope.allocatedPaise)} for ${envelope.name}. Edit`}
        >
          {formatCurrency(envelope.allocatedPaise)}
          <PencilIcon className="size-3 text-muted-foreground opacity-60 group-hover:opacity-100" />
        </button>
      ) : (
        <NumberInput
          id={inputId}
          value={draft}
          autoFocus
          disabled={updateAllocation.isPending}
          onChange={(e) => setDraft(e.target.value)}
          onFocus={(e) => e.target.select()}
          onBlur={save}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              save();
            }
            if (e.key === 'Escape') setDraft(null);
          }}
          className="h-7 w-32 text-right text-sm sm:ml-auto"
        />
      )}
    </div>
  );
}
