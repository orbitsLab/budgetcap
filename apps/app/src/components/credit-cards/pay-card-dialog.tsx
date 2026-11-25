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
import { cn } from '@budgetcap/ui/lib/utils';
import { useState } from 'react';
import { useServerAccounts } from '@/hooks/use-server-accounts';
import type { ServerCreditCard } from '@/hooks/use-server-credit-cards';
import { useCreateTransaction } from '@/hooks/use-server-transactions';
import { cardUsage, HEALTHY_USAGE_PERCENT } from '@/lib/credit-cards';
import {
  currencySymbol,
  formatCurrency,
  fromMinor,
  getLocale,
} from '@/lib/currency';
import { todayInputValue, toNoonIso } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { transactionAmountMinor } from '@/lib/transactions';

/**
 * Records a credit card bill payment as a transfer from a bank account to the
 * card. Envelopes are untouched: the spending was budgeted when it happened.
 */
export function PayCardDialog({
  card,
  open,
  onOpenChange,
}: {
  card: ServerCreditCard;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Pay {card.name}</DialogTitle>
          <DialogDescription>
            Moves money from an account to the card. Your envelopes already paid
            for this spending, so they do not change.
          </DialogDescription>
        </DialogHeader>
        {open && <PayCardForm card={card} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function PayCardForm({
  card,
  onDone,
}: {
  card: ServerCreditCard;
  onDone: () => void;
}) {
  const accountsQuery = useServerAccounts();
  const accounts = (accountsQuery.data ?? []).filter(
    (account) => account.isActive,
  );
  const createTransaction = useCreateTransaction();
  const usage = cardUsage(card);
  const owedMinor = Math.max(card.owedMinor, 0);
  const [amount, setAmount] = useState(owedMinor ? fromMinor(owedMinor) : '');
  const [accountId, setAccountId] = useState(
    () => accounts.find((account) => account.isDefault)?.id ?? '',
  );
  const [date, setDate] = useState(todayInputValue);

  // Accounts may still be loading when the form opens.
  const selectedAccountId =
    accountId || accounts.find((account) => account.isDefault)?.id || '';
  const account = accounts.find((item) => item.id === selectedAccountId);
  const amountMinor = transactionAmountMinor(amount);

  const presets = [
    { key: 'full', label: 'Full amount', minor: owedMinor },
    {
      key: 'healthy',
      label: `Get to ${HEALTHY_USAGE_PERCENT}%`,
      minor: usage.toHealthyMinor,
    },
  ].filter(
    (preset, index, all) =>
      preset.minor > 0 &&
      all.findIndex((other) => other.minor === preset.minor) === index,
  );

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!amountMinor) {
      toast.add({
        title: 'Enter a valid amount',
        description: 'The amount must be greater than zero.',
      });
      return;
    }
    if (!account) {
      toast.add({ title: 'Choose the account you are paying from' });
      return;
    }

    createTransaction.mutate(
      {
        type: 'TRANSFER',
        amountMinor,
        accountId: account.id,
        creditCardId: card.id,
        payee: `${card.name} bill`,
        date: toNoonIso(date),
      },
      {
        onSuccess: () => {
          toast.add({
            title: 'Payment recorded',
            description: `${formatCurrency(amountMinor)} from ${account.name} to ${card.name}.`,
          });
          onDone();
        },
        onError: (error) =>
          toast.add({
            title: 'Could not record the payment',
            description: errorMessage(error),
          }),
      },
    );
  }

  const leavesOwed = owedMinor - (amountMinor ?? 0);
  const overdraws =
    account && amountMinor && account.balanceMinor < amountMinor;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-2">
        <Label htmlFor="pay-amount">Amount ({currencySymbol()})</Label>
        <NumberInput
          id="pay-amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0.00"
          autoFocus
          required
        />
        {presets.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {presets.map((preset) => (
              <button
                key={preset.key}
                type="button"
                onClick={() => setAmount(fromMinor(preset.minor))}
                aria-pressed={amountMinor === preset.minor}
                className={cn(
                  'rounded-full border px-2.5 py-1 text-xs tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  amountMinor === preset.minor
                    ? 'border-primary/40 bg-primary/10 text-accent-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                {preset.label} · {formatCurrency(preset.minor)}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="pay-account">Pay from</Label>
          <Select
            value={selectedAccountId}
            items={accounts.map((item) => ({
              value: item.id,
              label: item.name,
            }))}
            onValueChange={(value) => setAccountId(value ?? '')}
          >
            <SelectTrigger id="pay-account" className="w-full">
              <SelectValue placeholder="Select account" />
            </SelectTrigger>
            <SelectContent>
              {accounts.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name} ({formatCurrency(item.balanceMinor)})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="pay-date">Date</Label>
          <DatePicker
            locale={getLocale()}
            id="pay-date"
            value={date}
            onChange={setDate}
            clearable={false}
          />
        </div>
      </div>

      <div aria-live="polite" className="space-y-1 text-xs">
        {amountMinor !== null && (
          <p className="text-muted-foreground">
            {leavesOwed > 0
              ? `${formatCurrency(leavesOwed)} stays on the card. Interest is usually charged on any part of the bill left unpaid after the due date.`
              : 'Pays off everything owed on this card.'}
          </p>
        )}
        {overdraws && (
          <p className="text-destructive">
            {account.name} has only {formatCurrency(account.balanceMinor)}.
          </p>
        )}
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={createTransaction.isPending}>
          {createTransaction.isPending ? 'Saving…' : 'Record payment'}
        </Button>
      </DialogFooter>
    </form>
  );
}
