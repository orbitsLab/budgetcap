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
import { toast } from '@budgetcap/ui/components/toast';
import { CoinsIcon } from '@budgetcap/ui/icons';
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
import { parseMonthKey, shiftMonthKey } from '@/lib/dates';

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
          envelope.spentPaise - envelope.transferredOutPaise,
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
          onAction={() => router.push('/envelopes')}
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
        isPending={fillAll.isPending}
        onFill={(mode) => {
          if (!householdId || envelopes.length === 0) return;
          fillAll.mutate(
            {
              householdId,
              envelopeIds: envelopes.map((envelope) => envelope.id),
              month,
              year,
              mode,
            },
            {
              onSuccess: () => {
                toast.add({
                  title:
                    mode === 'add'
                      ? 'Defaults added to envelopes'
                      : 'Envelopes set to their defaults',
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

function FillDialog({
  open,
  onOpenChange,
  isPending,
  onFill,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPending: boolean;
  onFill: (mode: 'add' | 'set') => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Fill envelopes from defaults</DialogTitle>
          <DialogDescription>
            Every active envelope in this month uses its default fill amount.
            Add keeps current allocations and adds the default; replace sets the
            allocation to the default.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onFill('set')}
            disabled={isPending}
          >
            Replace
          </Button>
          <Button onClick={() => onFill('add')} disabled={isPending}>
            {isPending ? 'Filling…' : 'Add defaults'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
