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
import { toast } from '@budgetcap/ui/components/toast';
import { useState } from 'react';
import {
  type EnvelopeWithData,
  useUpdateAllocation,
  useUpdateEnvelope,
} from '@/hooks/use-budget';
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
import { monthlyNeeded } from '@/lib/goals';

/** A date input value as the noon-UTC deadline the API stores, or null. */
export function toDeadline(value: string): string | null {
  return value ? toNoonIso(value) : null;
}

/**
 * A goal's name, target, deadline and monthly amount, saved in place on the
 * goal's page.
 */
export function GoalForm({ goal }: { goal: EnvelopeWithData }) {
  const updateEnvelope = useUpdateEnvelope();
  const [name, setName] = useState(goal.name);
  const [target, setTarget] = useState(
    goal.goalAmountMinor ? fromMinor(goal.goalAmountMinor) : '',
  );
  const [deadline, setDeadline] = useState(
    goal.goalDeadline ? goal.goalDeadline.slice(0, 10) : '',
  );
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
        updateEnvelope.mutate(
          {
            envelopeId: goal.id,
            name: name.trim(),
            goalAmountMinor: targetMinor,
            goalDeadline: toDeadline(deadline),
            initialAmountMinor: monthlyMinor,
          },
          {
            onSuccess: () => toast.add({ title: 'Goal updated' }),
            onError: (error) =>
              toast.add({
                title: 'Could not update the goal',
                description: errorMessage(error),
              }),
          },
        );
      }}
      className="space-y-4"
    >
      <div className="grid gap-2">
        <Label htmlFor="edit-goal-name">Goal name</Label>
        <Input
          id="edit-goal-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="off"
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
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
      </div>

      <MonthlyAmountField
        id="edit-goal-monthly"
        value={monthly}
        onChange={setMonthly}
        suggestedMinor={suggested}
      />

      <div className="flex justify-end">
        <Button type="submit" disabled={!valid || updateEnvelope.isPending}>
          {updateEnvelope.isPending ? 'Saving…' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}

/**
 * Monthly amount for a goal, used by "Fill from defaults" on the Budget page.
 * Offers the amount that meets the deadline when one is set.
 */
export function MonthlyAmountField({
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

/**
 * Adds money to a goal's allocation for the current month. Open while
 * `goal` is set.
 */
export function AddFundsDialog({
  goal,
  onClose,
}: {
  goal: EnvelopeWithData | null;
  onClose: () => void;
}) {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  return (
    <Dialog open={goal !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add funds to {goal?.name}</DialogTitle>
          <DialogDescription>
            Adds to the allocation for{' '}
            {now.toLocaleDateString(getLocale(), {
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
            month={month}
            year={year}
            onDone={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function AddFundsForm({
  goal,
  month,
  year,
  onDone,
}: {
  goal: EnvelopeWithData;
  month: number;
  year: number;
  onDone: () => void;
}) {
  const updateAllocation = useUpdateAllocation();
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
        updateAllocation.mutate(
          {
            envelopeId: goal.id,
            month,
            year,
            amountMinor: goal.allocatedMinor + amountMinor,
          },
          {
            onSuccess: () => {
              toast.add({
                title: 'Funds allocated',
                description: `${formatCurrency(amountMinor)} added to ${goal.name}.`,
              });
              onDone();
            },
            onError: (error) =>
              toast.add({
                title: 'Could not add funds',
                description: errorMessage(error),
              }),
          },
        );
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
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={!valid || updateAllocation.isPending}>
          {updateAllocation.isPending ? 'Adding…' : 'Add funds'}
        </Button>
      </DialogFooter>
    </form>
  );
}
