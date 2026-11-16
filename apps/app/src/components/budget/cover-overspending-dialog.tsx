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
import { useState } from 'react';
import type { EnvelopeWithData } from '@/hooks/use-budget';
import { useCreateTransaction } from '@/hooks/use-server-transactions';
import { formatCurrency, toPaise } from '@/lib/currency';
import {
  currentMonthKey,
  formatMonthKey,
  type MonthKey,
  todayInputValue,
  toNoonIso,
} from '@/lib/dates';
import { errorMessage } from '@/lib/errors';

/** Amount as a plain rupee string for an input, e.g. `1499.5`. */
function rupees(paise: number): string {
  return String(paise / 100);
}

/**
 * Moves money from another envelope into an overspent one, dated inside the
 * month being budgeted.
 */
export function CoverOverspendingDialog({
  envelope,
  envelopes,
  month,
  onClose,
}: {
  envelope: EnvelopeWithData | null;
  envelopes: EnvelopeWithData[];
  month: MonthKey;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={envelope !== null}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Cover {envelope?.name}</DialogTitle>
          <DialogDescription>
            {envelope
              ? `${envelope.name} is ${formatCurrency(-envelope.availablePaise)} over in ${formatMonthKey(month)}. Move money in from another envelope.`
              : ''}
          </DialogDescription>
        </DialogHeader>
        {envelope && (
          <CoverForm
            key={envelope.id}
            envelope={envelope}
            sources={envelopes.filter(
              (source) =>
                source.id !== envelope.id && source.availablePaise > 0,
            )}
            month={month}
            onDone={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CoverForm({
  envelope,
  sources,
  month,
  onDone,
}: {
  envelope: EnvelopeWithData;
  sources: EnvelopeWithData[];
  month: MonthKey;
  onDone: () => void;
}) {
  const createTransfer = useCreateTransaction();
  const shortfall = -envelope.availablePaise;
  const bestSource =
    sources.find((source) => source.availablePaise >= shortfall) ?? sources[0];
  const [sourceId, setSourceId] = useState(bestSource?.id ?? '');
  const [amount, setAmount] = useState(() =>
    bestSource ? rupees(Math.min(shortfall, bestSource.availablePaise)) : '',
  );

  const source = sources.find((item) => item.id === sourceId);
  const amountInPaise = toPaise(amount);
  const valid =
    !!source && amountInPaise > 0 && amountInPaise <= source.availablePaise;

  if (sources.length === 0) {
    return (
      <>
        <p className="text-sm text-muted-foreground">
          No other envelope has money left this month. Add income or raise an
          allocation first.
        </p>
        <DialogFooter>
          <Button variant="outline" onClick={onDone}>
            Close
          </Button>
        </DialogFooter>
      </>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid || !source) return;
        // Date the transfer inside the budgeted month so it counts there.
        const date =
          month === currentMonthKey() ? todayInputValue() : `${month}-01`;
        createTransfer.mutate(
          {
            type: 'TRANSFER',
            amountInPaise,
            envelopeId: source.id,
            toEnvelopeId: envelope.id,
            date: toNoonIso(date),
            notes: `Cover ${envelope.name} overspending`,
          },
          {
            onSuccess: () => {
              toast.add({
                title: 'Overspending covered',
                description: `Moved ${formatCurrency(amountInPaise)} from ${source.name} to ${envelope.name}.`,
              });
              onDone();
            },
            onError: (error) =>
              toast.add({
                title: 'Could not move the money',
                description: errorMessage(error),
              }),
          },
        );
      }}
    >
      <div className="grid gap-2">
        <Label htmlFor="cover-source">Take from</Label>
        <Select
          value={sourceId}
          onValueChange={(value) => {
            const next = sources.find((item) => item.id === value);
            setSourceId(value ?? '');
            if (next) {
              setAmount(rupees(Math.min(shortfall, next.availablePaise)));
            }
          }}
          items={sources.map((item) => ({ value: item.id, label: item.name }))}
        >
          <SelectTrigger id="cover-source" className="w-full">
            <SelectValue placeholder="Choose an envelope" />
          </SelectTrigger>
          <SelectContent>
            {sources.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name} ({formatCurrency(item.availablePaise)} left)
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="cover-amount">Amount (₹)</Label>
        <NumberInput
          id="cover-amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          aria-describedby="cover-amount-hint"
          required
        />
        <p id="cover-amount-hint" className="text-xs text-muted-foreground">
          {source && amountInPaise > source.availablePaise
            ? `${source.name} only has ${formatCurrency(source.availablePaise)} left.`
            : `${formatCurrency(shortfall)} brings ${envelope.name} back to zero.`}
        </p>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={!valid || createTransfer.isPending}>
          {createTransfer.isPending ? 'Moving…' : 'Move money'}
        </Button>
      </DialogFooter>
    </form>
  );
}
