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
import { useState } from 'react';
import {
  type CardBrand,
  type ServerCreditCard,
  useSaveCreditCard,
} from '@/hooks/use-server-credit-cards';
import { cardBrands } from '@/lib/credit-cards';
import { currencySymbol, fromMinor, toMinor } from '@/lib/currency';
import { errorMessage } from '@/lib/errors';

/** Header button that opens the add-card dialog. */
export function AddCreditCard() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <PlusIcon className="size-4" />
        Add card
      </Button>
      <CreditCardDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

/**
 * Adds a credit card, or edits `card` when one is given. The form starts
 * fresh each time the dialog opens.
 */
export function CreditCardDialog({
  card,
  open,
  onOpenChange,
}: {
  card?: ServerCreditCard;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{card ? 'Edit card' : 'Add credit card'}</DialogTitle>
          <DialogDescription>
            Only the details needed to track it. Never your full card number,
            expiry or CVV.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <CreditCardForm card={card} onDone={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

/** The first `max` digits of a text field's value. */
function digitsOnly(value: string, max: number): string {
  return value.replace(/\D/g, '').slice(0, max);
}

/** Day 1–31 from a text field, or null when it is not one. */
function parseDay(value: string): number | null {
  const day = Number(value);
  return Number.isInteger(day) && day >= 1 && day <= 31 ? day : null;
}

/** What is wrong with the entered card details, or null when they are valid. */
function formProblem(card: {
  name: string;
  lastFour: string | null;
  creditLimitMinor: number;
  openingOwedMinor: number;
  statementDay: number | null;
  dueDay: number | null;
}): string | null {
  if (!card.name) return 'Give the card a name';
  if (!Number.isFinite(card.creditLimitMinor) || card.creditLimitMinor <= 0) {
    return 'Enter the credit limit';
  }
  if (!Number.isFinite(card.openingOwedMinor) || card.openingOwedMinor < 0) {
    return 'Amount owed cannot be negative';
  }
  if (!card.statementDay || !card.dueDay) {
    return 'Bill and due days must be between 1 and 31';
  }
  if (card.lastFour && !/^\d{4}$/.test(card.lastFour)) {
    return 'Last four digits must be 4 numbers';
  }
  return null;
}

/**
 * Card details form. In a dialog it has Cancel and Add or Save; `inline`
 * shows only Save, for a page that keeps the form open.
 */
export function CreditCardForm({
  card,
  onDone,
  inline = false,
}: {
  card?: ServerCreditCard;
  onDone?: () => void;
  inline?: boolean;
}) {
  const [name, setName] = useState(card?.name ?? '');
  const [brand, setBrand] = useState<CardBrand>(card?.brand ?? 'VISA');
  const [lastFour, setLastFour] = useState(card?.lastFour ?? '');
  const [limit, setLimit] = useState(
    card ? fromMinor(card.creditLimitMinor) : '',
  );
  const [openingOwed, setOpeningOwed] = useState(
    card ? fromMinor(card.openingOwedMinor) : '0',
  );
  const [statementDay, setStatementDay] = useState(
    card ? String(card.statementDay) : '',
  );
  const [dueDay, setDueDay] = useState(card ? String(card.dueDay) : '');
  const saveCard = useSaveCreditCard();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      name: name.trim(),
      brand,
      lastFour: lastFour || null,
      creditLimitMinor: toMinor(limit),
      openingOwedMinor: toMinor(openingOwed || '0'),
      statementDay: parseDay(statementDay),
      dueDay: parseDay(dueDay),
    };
    const problem = formProblem(payload);
    if (problem || !payload.statementDay || !payload.dueDay) {
      toast.add({ title: problem ?? 'Check the bill dates' });
      return;
    }

    saveCard.mutate(
      {
        ...payload,
        id: card?.id,
        statementDay: payload.statementDay,
        dueDay: payload.dueDay,
      },
      {
        onSuccess: () => {
          toast.add({ title: card ? 'Card updated' : 'Card added' });
          onDone?.();
        },
        onError: (error) =>
          toast.add({
            title: card
              ? 'Could not update the card'
              : 'Could not add the card',
            description: errorMessage(error),
          }),
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-2">
        <Label htmlFor="card-name">Name</Label>
        <Input
          id="card-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="HDFC Millennia…"
          autoComplete="off"
          required
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="card-brand">Network</Label>
          <Select
            value={brand}
            items={cardBrands}
            onValueChange={(value) => {
              if (value) setBrand(value as CardBrand);
            }}
          >
            <SelectTrigger id="card-brand" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {cardBrands.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="card-last-four">Last 4 digits (optional)</Label>
          <Input
            id="card-last-four"
            value={lastFour}
            onChange={(e) => setLastFour(digitsOnly(e.target.value, 4))}
            inputMode="numeric"
            placeholder="4242"
            autoComplete="off"
            spellCheck={false}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="card-limit">Credit limit ({currencySymbol()})</Label>
          <NumberInput
            id="card-limit"
            value={limit}
            onChange={(e) => setLimit(e.target.value)}
            placeholder="0.00"
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="card-owed">Owed today ({currencySymbol()})</Label>
          <NumberInput
            id="card-owed"
            value={openingOwed}
            onChange={(e) => setOpeningOwed(e.target.value)}
            aria-describedby="card-owed-hint"
          />
        </div>
      </div>
      <p id="card-owed-hint" className="-mt-2 text-xs text-muted-foreground">
        What the card already owed before you track it here. New spending on the
        card adds to it.
      </p>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="card-statement-day">Bill generates on day</Label>
          <Input
            id="card-statement-day"
            value={statementDay}
            onChange={(e) => setStatementDay(digitsOnly(e.target.value, 2))}
            inputMode="numeric"
            placeholder="5"
            autoComplete="off"
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="card-due-day">Payment due on day</Label>
          <Input
            id="card-due-day"
            value={dueDay}
            onChange={(e) => setDueDay(digitsOnly(e.target.value, 2))}
            inputMode="numeric"
            placeholder="25"
            autoComplete="off"
            required
          />
        </div>
      </div>

      <FormActions
        inline={inline}
        editing={Boolean(card)}
        pending={saveCard.isPending}
        onCancel={onDone}
      />
    </form>
  );
}

/** Save button for the inline form; Cancel and Add or Save in a dialog. */
function FormActions({
  inline,
  editing,
  pending,
  onCancel,
}: {
  inline: boolean;
  editing: boolean;
  pending: boolean;
  onCancel?: () => void;
}) {
  const label = editing
    ? pending
      ? 'Saving…'
      : 'Save changes'
    : pending
      ? 'Adding…'
      : 'Add card';
  const submit = (
    <Button type="submit" disabled={pending}>
      {label}
    </Button>
  );

  if (inline) return <div className="flex justify-end">{submit}</div>;
  return (
    <DialogFooter>
      <Button type="button" variant="outline" onClick={onCancel}>
        Cancel
      </Button>
      {submit}
    </DialogFooter>
  );
}
