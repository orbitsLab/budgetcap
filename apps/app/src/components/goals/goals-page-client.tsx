'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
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
import { Progress } from '@budgetcap/ui/components/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@budgetcap/ui/components/select';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { toast } from '@budgetcap/ui/components/toast';
import {
  PencilIcon,
  PlusIcon,
  TargetIcon,
  Trash2Icon,
} from '@budgetcap/ui/icons';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import type { EnvelopeSetWithData, EnvelopeWithData } from '@/hooks/use-budget';
import {
  useCreateEnvelope,
  useDeleteEnvelope,
  useUpdateAllocation,
  useUpdateEnvelope,
} from '@/hooks/use-budget';
import { useServerBudget } from '@/hooks/use-server-budget';
import { formatCurrency } from '@/lib/currency';

type GoalEnvelope = EnvelopeWithData & { setName: string };

const goalSkeletons = ['goal-1', 'goal-2', 'goal-3'];

function toDeadline(value: string): string | null {
  return value ? new Date(`${value}T12:00:00`).toISOString() : null;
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

  const totalTarget = goals.reduce(
    (sum, goal) => sum + (goal.goalAmountInPaise ?? 0),
    0,
  );
  const totalSaved = goals.reduce(
    (sum, goal) => sum + Math.max(goal.availablePaise, 0),
    0,
  );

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
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {goalSkeletons.map((key) => (
            <Skeleton key={key} className="h-56 rounded-xl" />
          ))}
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
          <div className="grid gap-3 sm:grid-cols-2">
            <Card className="bg-linear-to-t from-primary/5 to-card">
              <CardContent className="py-4">
                <p className="text-xs text-muted-foreground">Saved</p>
                <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight">
                  {formatCurrency(totalSaved)}
                </p>
              </CardContent>
            </Card>
            <Card className="bg-linear-to-t from-primary/5 to-card">
              <CardContent className="py-4">
                <p className="text-xs text-muted-foreground">Target</p>
                <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight">
                  {formatCurrency(totalTarget)}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {goals.map((goal) => {
              const target = goal.goalAmountInPaise ?? 0;
              const saved = Math.max(goal.availablePaise, 0);
              const percent =
                target > 0 ? Math.min((saved / target) * 100, 100) : 0;

              return (
                <Card key={goal.id}>
                  <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                    <div className="min-w-0">
                      <CardTitle className="flex items-center gap-2 truncate text-base font-medium">
                        <TargetIcon className="size-4 shrink-0 text-accent-foreground" />
                        <span className="truncate">{goal.name}</span>
                      </CardTitle>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {goal.setName}
                        {goal.goalDeadline
                          ? ` · due ${new Date(
                              goal.goalDeadline,
                            ).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}`
                          : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-muted-foreground hover:bg-primary/10 hover:text-accent-foreground"
                        aria-label={`Edit ${goal.name}`}
                        onClick={() => setEditing(goal)}
                      >
                        <PencilIcon className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Delete ${goal.name}`}
                        onClick={() => setDeleting(goal)}
                      >
                        <Trash2Icon className="size-3.5" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Progress value={percent} />
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="font-medium tabular-nums">
                        {formatCurrency(saved)}
                      </span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        of {formatCurrency(target)}
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
                      onClick={() => setFunding(goal)}
                    >
                      <PlusIcon className="size-3.5" />
                      Add funds
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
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
                description:
                  error instanceof Error ? error.message : 'Please try again.',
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

      <DeleteGoalDialog
        goal={deleting}
        onClose={() => setDeleting(null)}
        isPending={deleteEnvelope.isPending}
        onDelete={() => {
          if (!deleting) return;
          deleteEnvelope.mutate(deleting.id, {
            onSuccess: () => {
              toast.add({ title: 'Goal deleted' });
              setDeleting(null);
            },
            onError: (error) =>
              toast.add({
                title: 'Could not delete the goal',
                description:
                  error instanceof Error ? error.message : 'Please try again.',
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
        onAdd={(amountInPaise) => {
          if (!funding) return;
          updateAllocation.mutate(
            {
              envelopeId: funding.id,
              month,
              year,
              amountInPaise: funding.allocatedPaise + amountInPaise,
            },
            {
              onSuccess: () => {
                toast.add({
                  title: 'Funds allocated',
                  description: `${formatCurrency(amountInPaise)} added to ${funding.name}.`,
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
    goalAmountInPaise: number;
    goalDeadline: string | null;
  }) => void;
}) {
  const [setId, setSetId] = useState('');
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [deadline, setDeadline] = useState('');

  const targetAmount = Number.parseFloat(target);
  const valid = setId !== '' && name.trim() !== '' && targetAmount > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New goal</DialogTitle>
          <DialogDescription>
            A goal is an envelope with a target amount and optional deadline.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            onCreate({
              envelopeSetId: setId,
              name: name.trim(),
              isGoal: true,
              goalAmountInPaise: Math.round(targetAmount * 100),
              goalDeadline: toDeadline(deadline),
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
            <Label htmlFor="goal-target">Target amount (₹)</Label>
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
              id="goal-deadline"
              value={deadline}
              onChange={setDeadline}
              placeholder="Pick a deadline"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!valid || isPending}>
              {isPending ? 'Creating…' : 'Create goal'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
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
    goalAmountInPaise: number;
    goalDeadline: string | null;
  }) => void;
}) {
  return (
    <Dialog open={goal !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit goal</DialogTitle>
          <DialogDescription>
            Update the target amount or deadline.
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
    goalAmountInPaise: number;
    goalDeadline: string | null;
  }) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(goal.name);
  const [target, setTarget] = useState(
    goal.goalAmountInPaise ? String(goal.goalAmountInPaise / 100) : '',
  );
  const [deadline, setDeadline] = useState(dateInputValue(goal.goalDeadline));

  const targetAmount = Number.parseFloat(target);
  const valid = name.trim() !== '' && targetAmount > 0;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onSave({
          name: name.trim(),
          goalAmountInPaise: Math.round(targetAmount * 100),
          goalDeadline: toDeadline(deadline),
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
        <Label htmlFor="edit-goal-target">Target amount (₹)</Label>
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
          id="edit-goal-deadline"
          value={deadline}
          onChange={setDeadline}
          placeholder="Pick a deadline"
        />
      </div>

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

function DeleteGoalDialog({
  goal,
  onClose,
  isPending,
  onDelete,
}: {
  goal: GoalEnvelope | null;
  onClose: () => void;
  isPending: boolean;
  onDelete: () => void;
}) {
  return (
    <Dialog open={goal !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Delete goal?</DialogTitle>
          <DialogDescription>
            Deleting {goal?.name} removes the envelope and its allocations. This
            cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onDelete} disabled={isPending}>
            {isPending ? 'Deleting…' : 'Delete goal'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
  onAdd: (amountInPaise: number) => void;
}) {
  const [amount, setAmount] = useState('');
  const amountInPaise = Math.round(Number.parseFloat(amount) * 100);
  const valid = amountInPaise > 0;

  return (
    <Dialog open={goal !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add funds to {goal?.name}</DialogTitle>
          <DialogDescription>
            Adds to the allocation for{' '}
            {new Date(year, month - 1).toLocaleDateString('en-IN', {
              month: 'long',
              year: 'numeric',
            })}
            . Goal progress comes from envelope availability.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            onAdd(amountInPaise);
          }}
          className="space-y-4"
        >
          <div className="grid gap-2">
            <Label htmlFor="goal-funds">Amount (₹)</Label>
            <NumberInput
              id="goal-funds"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              autoFocus
              required
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!valid || isPending}>
              {isPending ? 'Adding…' : 'Add funds'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
