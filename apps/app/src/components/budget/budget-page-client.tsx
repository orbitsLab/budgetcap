'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@budgetcap/ui/components/dialog';
import {
  RadioGroup,
  RadioGroupItem,
} from '@budgetcap/ui/components/radio-group';
import { toast } from '@budgetcap/ui/components/toast';
import { CoinsIcon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import {
  BudgetSetCard,
  BudgetSetCardSkeleton,
} from '@/components/budget/budget-set-card';
import { BudgetSummary } from '@/components/budget/budget-summary';
import { CoverOverspendingDialog } from '@/components/budget/cover-overspending-dialog';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { MonthPicker } from '@/components/month-picker';
import { PageHeader } from '@/components/page-header';
import { useActiveHouseholdId } from '@/hooks/use-active-household';
import type { EnvelopeWithData } from '@/hooks/use-budget';
import { useFillAllAllocations } from '@/hooks/use-budget';
import { useMonthParam } from '@/hooks/use-month-param';
import {
  useServerBudget,
  useServerBudgetSummary,
} from '@/hooks/use-server-budget';
import { formatCurrency } from '@/lib/currency';
import { parseMonthKey, shiftMonthKey } from '@/lib/dates';
import { goalProgress } from '@/lib/goals';

export function BudgetPageClient() {
  const router = useRouter();
  const householdId = useActiveHouseholdId();
  const [monthKey, setMonthKey] = useMonthParam();
  const { month, year } = parseMonthKey(monthKey);
  const previousMonthKey = shiftMonthKey(monthKey, -1);
  const previous = parseMonthKey(previousMonthKey);
  const [covering, setCovering] = useState<EnvelopeWithData | null>(null);
  const [fillOpen, setFillOpen] = useState(false);
  const [selectedSetId, setSelectedSetId] = useState<string | null>(null);

  const budgetQuery = useServerBudget(month, year);
  const previousBudgetQuery = useServerBudget(previous.month, previous.year);
  const summaryQuery = useServerBudgetSummary(month, year);
  const fillAll = useFillAllAllocations();

  const sets = useMemo(() => budgetQuery.data ?? [], [budgetQuery.data]);
  const envelopes = useMemo(() => sets.flatMap((set) => set.envelopes), [sets]);
  // A set picked in the summary legend; ignored once it is gone.
  const selectedSet = sets.find((set) => set.id === selectedSetId);

  // Last month's expenses per envelope; transfers out are not spending.
  const lastMonthSpent = useMemo(() => {
    const spent = new Map<string, number>();
    for (const set of previousBudgetQuery.data ?? []) {
      for (const envelope of set.envelopes) {
        spent.set(
          envelope.id,
          envelope.spentMinor - envelope.transferredOutMinor,
        );
      }
    }
    return spent;
  }, [previousBudgetQuery.data]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Budget"
        description="Allocate income into envelopes and track what is left."
        actions={
          <>
            <Button
              variant="outline"
              className="text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
              onClick={() => setFillOpen(true)}
              disabled={envelopes.length === 0 || !householdId}
            >
              <CoinsIcon className="size-4" />
              Fill from defaults
            </Button>
            <MonthPicker
              value={monthKey}
              onChange={(value) => value !== 'all' && setMonthKey(value)}
            />
          </>
        }
      />

      {summaryQuery.isError ? (
        <ErrorState
          message="The month summary could not be loaded."
          onRetry={() => summaryQuery.refetch()}
        />
      ) : (
        <BudgetSummary
          summary={summaryQuery.data}
          sets={sets}
          selectedSetId={selectedSet?.id ?? null}
          onSelectSet={(id) =>
            setSelectedSetId((current) => (current === id ? null : id))
          }
          onClearSet={() => setSelectedSetId(null)}
        />
      )}

      {budgetQuery.isError ? (
        <ErrorState
          message="The budget could not be loaded."
          onRetry={() => budgetQuery.refetch()}
        />
      ) : budgetQuery.isPending ? (
        <div className="grid gap-4">
          <BudgetSetCardSkeleton rows={4} />
          <BudgetSetCardSkeleton rows={2} />
        </div>
      ) : sets.length === 0 ? (
        <EmptyState
          variant="budgets"
          title="No envelopes to budget yet"
          description="Create an envelope set and add envelopes before allocating money."
          actionLabel="Manage envelopes"
          onAction={() => router.push('/app/envelopes')}
        />
      ) : (
        <div className="grid gap-4">
          {(selectedSet ? [selectedSet] : sets).map((set) => (
            <BudgetSetCard
              key={set.id}
              set={set}
              month={monthKey}
              previousMonth={previousMonthKey}
              lastMonthSpent={lastMonthSpent}
              onCover={setCovering}
            />
          ))}
        </div>
      )}

      <CoverOverspendingDialog
        envelope={covering}
        envelopes={envelopes}
        month={monthKey}
        onClose={() => setCovering(null)}
      />

      <FillDialog
        open={fillOpen}
        onOpenChange={setFillOpen}
        envelopes={envelopes}
        toBudgetMinor={summaryQuery.data?.toBudgetMinor}
        isPending={fillAll.isPending}
        onFill={(mode, envelopeIds) => {
          if (!householdId || envelopeIds.length === 0) return;
          fillAll.mutate(
            { householdId, envelopeIds, month, year, mode },
            {
              onSuccess: () => {
                toast.add({
                  title:
                    envelopeIds.length === 1
                      ? '1 envelope filled'
                      : `${envelopeIds.length} envelopes filled`,
                });
                setFillOpen(false);
              },
              onError: (error) =>
                toast.add({
                  title: 'Could not fill envelopes',
                  description:
                    error instanceof Error
                      ? error.message
                      : 'Please try again.',
                }),
            },
          );
        }}
      />
    </div>
  );
}

/** How "Fill from defaults" changes this month's allocations. */
type FillMode = 'top-up' | 'add';

/** One envelope's allocation before and after a fill. */
interface FillChange {
  envelope: EnvelopeWithData;
  afterMinor: number;
}

/**
 * Allocations a fill would change. Archived envelopes and goals that have
 * reached their target are skipped. Top up raises an allocation to the
 * default and never lowers it; add puts the default on top.
 */
function fillChanges(
  envelopes: EnvelopeWithData[],
  mode: FillMode,
): FillChange[] {
  return envelopes.flatMap((envelope) => {
    const reached =
      envelope.isGoal && goalProgress(envelope).status === 'reached';
    const fill = envelope.initialAmountMinor;
    if (envelope.isArchived || reached || fill <= 0) return [];
    if (mode === 'top-up') {
      return envelope.allocatedMinor < fill
        ? [{ envelope, afterMinor: fill }]
        : [];
    }
    return [{ envelope, afterMinor: envelope.allocatedMinor + fill }];
  });
}

const fillModes: { value: FillMode; label: string; description: string }[] = [
  {
    value: 'top-up',
    label: 'Top up to defaults',
    description:
      'Raises each envelope to its default. Envelopes already at or above it are left alone.',
  },
  {
    value: 'add',
    label: 'Add defaults on top',
    description:
      'Adds each default to what is already budgeted this month, for example a second payday.',
  },
];

function FillDialog({
  open,
  onOpenChange,
  envelopes,
  toBudgetMinor,
  isPending,
  onFill,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  envelopes: EnvelopeWithData[];
  toBudgetMinor: number | undefined;
  isPending: boolean;
  onFill: (mode: 'add' | 'set', envelopeIds: string[]) => void;
}) {
  const [mode, setMode] = useState<FillMode>('top-up');
  const changes = fillChanges(envelopes, mode);
  const addedMinor = changes.reduce(
    (sum, change) => sum + change.afterMinor - change.envelope.allocatedMinor,
    0,
  );
  const leftAfter =
    toBudgetMinor === undefined ? undefined : toBudgetMinor - addedMinor;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Fill envelopes from defaults</DialogTitle>
          <DialogDescription>
            Uses each envelope&apos;s default fill amount. Goals that have
            reached their target are skipped.
          </DialogDescription>
        </DialogHeader>

        <RadioGroup
          value={mode}
          onValueChange={(value) => setMode(value as FillMode)}
          aria-label="Fill method"
        >
          {fillModes.map((option) => (
            // biome-ignore lint/a11y/noLabelWithoutControl: the radio inside is the control
            <label
              key={option.value}
              className="flex cursor-pointer gap-3 rounded-lg border p-3 transition-colors has-data-checked:border-primary has-data-checked:bg-primary/5"
            >
              <RadioGroupItem value={option.value} className="mt-0.5" />
              <span className="space-y-0.5">
                <span className="block text-sm font-medium">
                  {option.label}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {option.description}
                </span>
              </span>
            </label>
          ))}
        </RadioGroup>

        {changes.length === 0 ? (
          <p className="rounded-lg bg-muted/50 p-3 text-sm text-muted-foreground">
            Every envelope is already at its default. Nothing to change.
          </p>
        ) : (
          <div className="space-y-2">
            <ul className="max-h-48 divide-y overflow-y-auto rounded-lg border text-sm">
              {changes.map(({ envelope, afterMinor }) => (
                <li
                  key={envelope.id}
                  className="flex items-center justify-between gap-3 px-3 py-2"
                >
                  <span className="min-w-0 truncate">{envelope.name}</span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {formatCurrency(envelope.allocatedMinor)} →{' '}
                    <span className="font-medium text-foreground">
                      {formatCurrency(afterMinor)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
            <dl className="flex justify-between gap-3 text-sm">
              <dt className="text-muted-foreground">Added to the budget</dt>
              <dd className="font-medium tabular-nums">
                {formatCurrency(addedMinor)}
              </dd>
            </dl>
            {leftAfter !== undefined && (
              <dl className="flex justify-between gap-3 text-sm">
                <dt className="text-muted-foreground">
                  {leftAfter < 0
                    ? 'Over-allocated after'
                    : 'Left to budget after'}
                </dt>
                <dd
                  className={cn(
                    'font-medium tabular-nums',
                    leftAfter < 0 && 'text-destructive',
                  )}
                >
                  {formatCurrency(Math.abs(leftAfter))}
                </dd>
              </dl>
            )}
          </div>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={() =>
              onFill(
                mode === 'top-up' ? 'set' : 'add',
                changes.map((change) => change.envelope.id),
              )
            }
            disabled={isPending || changes.length === 0}
          >
            {isPending
              ? 'Filling…'
              : changes.length === 0
                ? 'Nothing to fill'
                : `Fill ${changes.length} ${changes.length === 1 ? 'envelope' : 'envelopes'}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
