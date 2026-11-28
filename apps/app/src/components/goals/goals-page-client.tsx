'use client';

import { Button } from '@budgetcap/ui/components/button';
import { DatePicker } from '@budgetcap/ui/components/date-picker';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@budgetcap/ui/components/dialog';
import { Input } from '@budgetcap/ui/components/input';
import { Label } from '@budgetcap/ui/components/label';
import { NumberInput } from '@budgetcap/ui/components/number-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@budgetcap/ui/components/select';
import { toast } from '@budgetcap/ui/components/toast';
import { PlusIcon } from '@budgetcap/ui/icons';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import {
  GoalCard,
  GoalCardSkeleton,
  type GoalEnvelope,
} from '@/components/goals/goal-card';
import {
  AddFundsDialog,
  MonthlyAmountField,
  toDeadline,
} from '@/components/goals/goal-forms';
import { GoalsSummary } from '@/components/goals/goals-summary';
import { InactiveSection } from '@/components/inactive-section';
import { PageHeader } from '@/components/page-header';
import { SummaryCardSkeleton } from '@/components/summary-card';
import type { EnvelopeSetWithData } from '@/hooks/use-budget';
import { useCreateEnvelope } from '@/hooks/use-budget';
import {
  useServerBudget,
  useServerEnvelopeSets,
} from '@/hooks/use-server-budget';
import { currencySymbol, getLocale, toMinor } from '@/lib/currency';
import { errorMessage } from '@/lib/errors';
import { type GoalStatus, goalProgress, monthlyNeeded } from '@/lib/goals';

const goalSkeletons = ['goal-1', 'goal-2', 'goal-3'];

export function GoalsPageClient() {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const budgetQuery = useServerBudget(month, year);
  const createEnvelope = useCreateEnvelope();

  const [createOpen, setCreateOpen] = useState(false);
  const [funding, setFunding] = useState<GoalEnvelope | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<GoalStatus | null>(null);

  const sets = useMemo(() => budgetQuery.data ?? [], [budgetQuery.data]);
  const goals = useMemo(
    () =>
      sets
        .flatMap((set) =>
          set.envelopes
            .filter((envelope) => envelope.isGoal && !envelope.isArchived)
            .map((envelope) => ({ ...envelope, setName: set.name })),
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [sets],
  );

  // Archived goals come from the envelope list, which keeps idle ones too.
  const envelopeSetsQuery = useServerEnvelopeSets();
  const archivedGoals = useMemo(
    () =>
      (envelopeSetsQuery.data ?? [])
        .flatMap((set) => set.envelopes)
        .filter((envelope) => envelope.isGoal && envelope.isArchived)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [envelopeSetsQuery.data],
  );

  // Goals with the status picked in the summary legend, or all of them.
  const visibleGoals = selectedStatus
    ? goals.filter((goal) => goalProgress(goal).status === selectedStatus)
    : goals;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Goals"
        description="Savings goals are envelopes with a target amount."
        actions={
          <Button
            onClick={() => setCreateOpen(true)}
            disabled={sets.length === 0}
          >
            <PlusIcon className="size-4" />
            New goal
          </Button>
        }
      />

      {budgetQuery.isError ? (
        <ErrorState
          message="Goals could not be loaded."
          onRetry={() => budgetQuery.refetch()}
        />
      ) : budgetQuery.isPending ? (
        <div className="grid gap-4">
          <SummaryCardSkeleton stats={3} legend={2} />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {goalSkeletons.map((key) => (
              <GoalCardSkeleton key={key} />
            ))}
          </div>
        </div>
      ) : sets.length === 0 ? (
        <EmptyState
          variant="budgets"
          title="Create an envelope set first"
          description="Goals live inside an envelope set. Set one up, then add a goal."
        />
      ) : goals.length === 0 ? (
        <EmptyState
          variant="budgets"
          title="No goals yet"
          description="Create a goal envelope and it will track progress toward a target amount."
        />
      ) : (
        <>
          <GoalsSummary
            goals={goals}
            selectedStatus={selectedStatus}
            onSelectStatus={(status) =>
              setSelectedStatus((current) =>
                current === status ? null : status,
              )
            }
            onClearStatus={() => setSelectedStatus(null)}
          />

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleGoals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                onFund={() => setFunding(goal)}
              />
            ))}
          </div>
        </>
      )}

      {!budgetQuery.isPending && archivedGoals.length > 0 && (
        <InactiveSection
          label="Archived"
          count={archivedGoals.length}
          description="Left out of your pickers and the monthly fill. Open one to restore it."
        >
          <ul className="divide-y rounded-xl border bg-card">
            {archivedGoals.map((goal) => (
              <li key={goal.id}>
                <Link
                  href={`/app/goals/${goal.id}`}
                  className="block truncate px-4 py-3 text-sm text-muted-foreground hover:bg-muted/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {goal.name}
                </Link>
              </li>
            ))}
          </ul>
        </InactiveSection>
      )}

      <NewGoalDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        sets={sets}
        isPending={createEnvelope.isPending}
        onCreate={(input) =>
          createEnvelope.mutate(input, {
            onSuccess: () => {
              toast.add({ title: 'Goal created' });
              setCreateOpen(false);
            },
            onError: (error) =>
              toast.add({
                title: 'Could not create the goal',
                description: errorMessage(error),
              }),
          })
        }
      />

      <AddFundsDialog goal={funding} onClose={() => setFunding(null)} />
    </div>
  );
}

function NewGoalDialog({
  open,
  onOpenChange,
  sets,
  isPending,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sets: EnvelopeSetWithData[];
  isPending: boolean;
  onCreate: (input: {
    envelopeSetId: string;
    name: string;
    isGoal: true;
    goalAmountMinor: number;
    goalDeadline: string | null;
    initialAmountMinor: number;
  }) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New goal</DialogTitle>
          <DialogDescription>
            A goal is an envelope with a target amount and optional deadline.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <NewGoalForm
            sets={sets}
            isPending={isPending}
            onCreate={onCreate}
            onCancel={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function NewGoalForm({
  sets,
  isPending,
  onCreate,
  onCancel,
}: {
  sets: EnvelopeSetWithData[];
  isPending: boolean;
  onCreate: Parameters<typeof NewGoalDialog>[0]['onCreate'];
  onCancel: () => void;
}) {
  const [setId, setSetId] = useState(sets[0]?.id ?? '');
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [deadline, setDeadline] = useState('');
  const [monthly, setMonthly] = useState('');

  const targetMinor = toMinor(target);
  const monthlyMinor = monthly.trim() === '' ? 0 : toMinor(monthly);
  const suggested = monthlyNeeded(targetMinor, deadline || null);
  const valid =
    setId !== '' &&
    name.trim() !== '' &&
    targetMinor > 0 &&
    !Number.isNaN(monthlyMinor);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onCreate({
          envelopeSetId: setId,
          name: name.trim(),
          isGoal: true,
          goalAmountMinor: targetMinor,
          goalDeadline: toDeadline(deadline),
          initialAmountMinor: monthlyMinor,
        });
      }}
      className="space-y-4"
    >
      <div className="grid gap-2">
        <Label htmlFor="goal-set">Envelope set</Label>
        <Select
          value={setId}
          onValueChange={(value) => setSetId(value ?? '')}
          items={sets.map((set) => ({ value: set.id, label: set.name }))}
        >
          <SelectTrigger id="goal-set" className="w-full">
            <SelectValue placeholder="Choose a set" />
          </SelectTrigger>
          <SelectContent>
            {sets.map((set) => (
              <SelectItem key={set.id} value={set.id}>
                {set.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="goal-name">Goal name</Label>
        <Input
          id="goal-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Emergency fund…"
          autoComplete="off"
          required
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="goal-target">Target amount ({currencySymbol()})</Label>
        <NumberInput
          id="goal-target"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          placeholder="0.00"
          required
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="goal-deadline">Deadline (optional)</Label>
        <DatePicker
          locale={getLocale()}
          id="goal-deadline"
          value={deadline}
          onChange={setDeadline}
          placeholder="Pick a deadline"
        />
      </div>

      <MonthlyAmountField
        id="goal-monthly"
        value={monthly}
        onChange={setMonthly}
        suggestedMinor={suggested}
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={!valid || isPending}>
          {isPending ? 'Creating…' : 'Create goal'}
        </Button>
      </DialogFooter>
    </form>
  );
}
