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
import { useMemo, useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import {
  GoalCard,
  GoalCardSkeleton,
  type GoalEnvelope,
} from '@/components/goals/goal-card';
import { GoalsSummary } from '@/components/goals/goals-summary';
import { PageHeader } from '@/components/page-header';
import { SummaryCardSkeleton } from '@/components/summary-card';
import type { EnvelopeSetWithData } from '@/hooks/use-budget';
import {
  useCreateEnvelope,
  useDeleteEnvelope,
  useUpdateAllocation,
  useUpdateEnvelope,
} from '@/hooks/use-budget';
import { useServerBudget } from '@/hooks/use-server-budget';
import {
  currencySymbol,
  formatCurrency,
  fromMinor,
  getLocale,
  quickAmounts,
  toMinor,
} from '@/lib/currency';
import { toNoonIso } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { type GoalStatus, goalProgress, monthlyNeeded } from '@/lib/goals';

const goalSkeletons = ['goal-1', 'goal-2', 'goal-3'];

function toDeadline(value: string): string | null {
  return value ? toNoonIso(value) : null;
}

function dateInputValue(deadline: string | null): string {
  return deadline ? deadline.slice(0, 10) : '';
}

export function GoalsPageClient() {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const budgetQuery = useServerBudget(month, year);
  const createEnvelope = useCreateEnvelope();
  const updateEnvelope = useUpdateEnvelope();
  const deleteEnvelope = useDeleteEnvelope();
  const updateAllocation = useUpdateAllocation();

  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<GoalEnvelope | null>(null);
  const [deleting, setDeleting] = useState<GoalEnvelope | null>(null);
  const [funding, setFunding] = useState<GoalEnvelope | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<GoalStatus | null>(null);

  const sets = useMemo(() => budgetQuery.data ?? [], [budgetQuery.data]);
  const goals = useMemo(
    () =>
      sets
        .flatMap((set) =>
          set.envelopes
            .filter((envelope) => envelope.isGoal)
            .map((envelope) => ({ ...envelope, setName: set.name })),
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [sets],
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
                onEdit={() => setEditing(goal)}
                onDelete={() => setDeleting(goal)}
                onFund={() => setFunding(goal)}
              />
            ))}
          </div>
        </>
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

      <EditGoalDialog
        goal={editing}
        onClose={() => setEditing(null)}
        isPending={updateEnvelope.isPending}
        onSave={(input) => {
          if (!editing) return;
          updateEnvelope.mutate(
            { envelopeId: editing.id, ...input },
            {
              onSuccess: () => {
                toast.add({ title: 'Goal updated' });
                setEditing(null);
              },
              onError: (error) =>
                toast.add({
                  title: 'Could not update the goal',
                  description:
                    error instanceof Error
                      ? error.message
                      : 'Please try again.',
                }),
            },
          );
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title="Delete goal?"
        description={`Deleting ${deleting?.name ?? 'this goal'} removes the envelope and its allocations. Its transactions become uncategorised. This cannot be undone.`}
        confirmLabel="Delete goal"
        isPending={deleteEnvelope.isPending}
        onConfirm={() => {
          if (!deleting) return;
          deleteEnvelope.mutate(deleting.id, {
            onSuccess: () => {
              toast.add({ title: 'Goal deleted' });
              setDeleting(null);
            },
            onError: (error) =>
              toast.add({
                title: 'Could not delete the goal',
                description: errorMessage(error),
              }),
          });
        }}
      />

      <AddFundsDialog
        goal={funding}
        onClose={() => setFunding(null)}
        month={month}
        year={year}
        isPending={updateAllocation.isPending}
        onAdd={(amountMinor) => {
          if (!funding) return;
          updateAllocation.mutate(
            {
              envelopeId: funding.id,
              month,
              year,
              amountMinor: funding.allocatedMinor + amountMinor,
            },
            {
              onSuccess: () => {
                toast.add({
                  title: 'Funds allocated',
                  description: `${formatCurrency(amountMinor)} added to ${funding.name}.`,
                });
                setFunding(null);
              },
              onError: (error) =>
                toast.add({
                  title: 'Could not add funds',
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

function EditGoalDialog({
  goal,
  onClose,
  isPending,
  onSave,
}: {
  goal: GoalEnvelope | null;
  onClose: () => void;
  isPending: boolean;
  onSave: (input: {
    name: string;
    goalAmountMinor: number;
    goalDeadline: string | null;
    initialAmountMinor: number;
  }) => void;
}) {
  return (
    <Dialog open={goal !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit goal</DialogTitle>
          <DialogDescription>
            Update the target, deadline or monthly amount.
          </DialogDescription>
        </DialogHeader>
        {goal && (
          <EditGoalForm
            key={goal.id}
            goal={goal}
            isPending={isPending}
            onSave={onSave}
            onCancel={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function EditGoalForm({
  goal,
  isPending,
  onSave,
  onCancel,
}: {
  goal: GoalEnvelope;
  isPending: boolean;
  onSave: (input: {
    name: string;
    goalAmountMinor: number;
    goalDeadline: string | null;
    initialAmountMinor: number;
  }) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(goal.name);
  const [target, setTarget] = useState(
    goal.goalAmountMinor ? fromMinor(goal.goalAmountMinor) : '',
  );
  const [deadline, setDeadline] = useState(dateInputValue(goal.goalDeadline));
  const [monthly, setMonthly] = useState(
    goal.initialAmountMinor ? fromMinor(goal.initialAmountMinor) : '',
  );

  const targetMinor = toMinor(target);
  const monthlyMinor = monthly.trim() === '' ? 0 : toMinor(monthly);
  const suggested = monthlyNeeded(
    targetMinor - Math.max(goal.availableMinor, 0),
    deadline || null,
  );
  const valid =
    name.trim() !== '' && targetMinor > 0 && !Number.isNaN(monthlyMinor);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onSave({
          name: name.trim(),
          goalAmountMinor: targetMinor,
          goalDeadline: toDeadline(deadline),
          initialAmountMinor: monthlyMinor,
        });
      }}
      className="space-y-4"
    >
      <div className="grid gap-2">
        <Label htmlFor="edit-goal-name">Goal name</Label>
        <Input
          id="edit-goal-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="edit-goal-target">
          Target amount ({currencySymbol()})
        </Label>
        <NumberInput
          id="edit-goal-target"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          required
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="edit-goal-deadline">Deadline (optional)</Label>
        <DatePicker
          locale={getLocale()}
          id="edit-goal-deadline"
          value={deadline}
          onChange={setDeadline}
          placeholder="Pick a deadline"
        />
      </div>

      <MonthlyAmountField
        id="edit-goal-monthly"
        value={monthly}
        onChange={setMonthly}
        suggestedMinor={suggested}
      />

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={!valid || isPending}>
          {isPending ? 'Saving…' : 'Save changes'}
        </Button>
      </DialogFooter>
    </form>
  );
}

/**
 * Monthly amount for a goal, used by "Fill from defaults" on the Budget page.
 * Offers the amount that meets the deadline when one is set.
 */
function MonthlyAmountField({
  id,
  value,
  onChange,
  suggestedMinor,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  suggestedMinor: number | null;
}) {
  const suggestedValue =
    suggestedMinor !== null ? fromMinor(suggestedMinor) : null;

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>Monthly amount ({currencySymbol()}, optional)</Label>
      <NumberInput
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0.00"
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">
        {suggestedMinor !== null && suggestedValue !== value ? (
          <>
            {formatCurrency(suggestedMinor)}/month makes the deadline.{' '}
            <button
              type="button"
              className="rounded-sm font-medium text-accent-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
              onClick={() => onChange(suggestedValue ?? '')}
            >
              Use it
            </button>
          </>
        ) : (
          'Budgeted into this goal each month when you fill from defaults.'
        )}
      </p>
    </div>
  );
}

function AddFundsDialog({
  goal,
  onClose,
  month,
  year,
  isPending,
  onAdd,
}: {
  goal: GoalEnvelope | null;
  onClose: () => void;
  month: number;
  year: number;
  isPending: boolean;
  onAdd: (amountMinor: number) => void;
}) {
  return (
    <Dialog open={goal !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add funds to {goal?.name}</DialogTitle>
          <DialogDescription>
            Adds to the allocation for{' '}
            {new Date(year, month - 1).toLocaleDateString(getLocale(), {
              month: 'long',
              year: 'numeric',
            })}
            . Progress counts the money left in this goal, so spending from it
            lowers progress.
          </DialogDescription>
        </DialogHeader>
        {goal && (
          <AddFundsForm
            key={goal.id}
            goal={goal}
            isPending={isPending}
            onAdd={onAdd}
            onCancel={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function AddFundsForm({
  goal,
  isPending,
  onAdd,
  onCancel,
}: {
  goal: GoalEnvelope;
  isPending: boolean;
  onAdd: (amountMinor: number) => void;
  onCancel: () => void;
}) {
  const [amount, setAmount] = useState('');
  const amountMinor = toMinor(amount);
  const valid = amountMinor > 0;
  const remaining =
    (goal.goalAmountMinor ?? 0) - Math.max(goal.availableMinor, 0);

  // Quick amounts: the two largest round figures, the monthly default and
  // what is left.
  const quickPicks = [
    ...quickAmounts()
      .slice(-2)
      .map((amount) => ({
        label: formatCurrency(toMinor(amount)),
        minor: toMinor(amount),
      })),
    ...(goal.initialAmountMinor > 0
      ? [
          {
            label: `Monthly ${formatCurrency(goal.initialAmountMinor)}`,
            minor: goal.initialAmountMinor,
          },
        ]
      : []),
    ...(remaining > 0
      ? [{ label: `The rest ${formatCurrency(remaining)}`, minor: remaining }]
      : []),
  ];

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onAdd(amountMinor);
      }}
      className="space-y-4"
    >
      <div className="grid gap-2">
        <Label htmlFor="goal-funds">Amount ({currencySymbol()})</Label>
        <NumberInput
          id="goal-funds"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          autoFocus
          required
        />
        <div className="flex flex-wrap gap-1.5">
          {quickPicks.map((quick) => (
            <Button
              key={quick.label}
              type="button"
              variant="outline"
              size="xs"
              aria-pressed={amountMinor === quick.minor}
              className="tabular-nums aria-pressed:border-primary aria-pressed:bg-primary/10"
              onClick={() => setAmount(fromMinor(quick.minor))}
            >
              {quick.label}
            </Button>
          ))}
        </div>
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={!valid || isPending}>
          {isPending ? 'Adding…' : 'Add funds'}
        </Button>
      </DialogFooter>
    </form>
  );
}
