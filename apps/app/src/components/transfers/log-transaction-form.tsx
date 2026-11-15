'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { DatePicker } from '@budgetcap/ui/components/date-picker';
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
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  Loader2,
  PlusIcon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { useState } from 'react';
import type { ServerAccount } from '@/hooks/use-server-accounts';
import type { ServerEnvelope } from '@/hooks/use-server-budget';
import { useCreateTransaction } from '@/hooks/use-server-transactions';
import { formatCurrency } from '@/lib/currency';

type TransactionType = 'EXPENSE' | 'INCOME';

export function LogTransactionForm({
  accounts,
  envelopes,
}: {
  accounts: ServerAccount[];
  envelopes: ServerEnvelope[];
}) {
  const createTransaction = useCreateTransaction();
  const [type, setType] = useState<TransactionType>('EXPENSE');
  const [amount, setAmount] = useState('');
  const [payee, setPayee] = useState('');
  const [accountId, setAccountId] = useState('');
  const [envelopeId, setEnvelopeId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const majorAmount = Number.parseFloat(amount);

    if (!majorAmount || majorAmount <= 0) {
      toast.add({
        title: 'Enter a valid amount',
        description: 'The amount must be greater than zero.',
      });
      return;
    }
    if (!payee.trim()) {
      toast.add({ title: 'Enter a payee or source' });
      return;
    }

    createTransaction.mutate(
      {
        type,
        amountInPaise: Math.round(majorAmount * 100),
        payee: payee.trim(),
        accountId: accountId || undefined,
        envelopeId: type === 'EXPENSE' ? envelopeId || undefined : undefined,
        date: new Date(`${date}T12:00:00`).toISOString(),
        notes: notes.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.add({
            title: type === 'EXPENSE' ? 'Expense recorded' : 'Income added',
            description: `${formatCurrency(Math.round(majorAmount * 100))} for ${payee.trim()}.`,
          });
          setAmount('');
          setPayee('');
          setNotes('');
        },
        onError: (error) => {
          toast.add({
            title: 'Could not save the transaction',
            description:
              error instanceof Error ? error.message : 'Please try again.',
          });
        },
      },
    );
  }

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <CardTitle className="text-base font-medium">
              {type === 'EXPENSE' ? 'Log an expense' : 'Record income'}
            </CardTitle>
            <CardDescription>
              {type === 'EXPENSE'
                ? 'Deducts money from the account and envelope.'
                : 'Adds money to the household account.'}
            </CardDescription>
          </div>

          <div className="flex rounded-lg bg-muted p-1">
            <button
              type="button"
              onClick={() => setType('EXPENSE')}
              aria-pressed={type === 'EXPENSE'}
              className={cn(
                'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                type === 'EXPENSE'
                  ? 'bg-background text-accent-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <ArrowUpRightIcon className="size-3.5" />
              Expense
            </button>
            <button
              type="button"
              onClick={() => setType('INCOME')}
              aria-pressed={type === 'INCOME'}
              className={cn(
                'flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                type === 'INCOME'
                  ? 'bg-background text-accent-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <ArrowDownLeftIcon className="size-3.5" />
              Income
            </button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tx-amount">Amount (₹)</Label>
              <NumberInput
                id="tx-amount"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tx-payee">
                {type === 'EXPENSE' ? 'Merchant or payee' : 'Income source'}
              </Label>
              <Input
                id="tx-payee"
                placeholder={type === 'EXPENSE' ? 'Grocery store…' : 'Salary…'}
                value={payee}
                onChange={(e) => setPayee(e.target.value)}
                autoComplete="off"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tx-account">Account</Label>
              <Select
                value={accountId}
                onValueChange={(value) => setAccountId(value ?? '')}
                items={accounts.map((account) => ({
                  value: account.id,
                  label: account.name,
                }))}
              >
                <SelectTrigger id="tx-account" className="w-full">
                  <SelectValue placeholder="Select account" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((account) => (
                    <SelectItem key={account.id} value={account.id}>
                      {account.name} ({formatCurrency(account.balanceInPaise)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {type === 'EXPENSE' && (
              <div className="space-y-1.5">
                <Label htmlFor="tx-envelope">Envelope</Label>
                <Select
                  value={envelopeId}
                  onValueChange={(value) => setEnvelopeId(value ?? '')}
                  items={envelopes.map((envelope) => ({
                    value: envelope.id,
                    label: envelope.name,
                  }))}
                >
                  <SelectTrigger id="tx-envelope" className="w-full">
                    <SelectValue placeholder="Choose envelope" />
                  </SelectTrigger>
                  <SelectContent>
                    {envelopes.map((envelope) => (
                      <SelectItem key={envelope.id} value={envelope.id}>
                        {envelope.name} (
                        {formatCurrency(envelope.availablePaise)} left)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tx-date">Date</Label>
              <DatePicker
                id="tx-date"
                value={date}
                onChange={setDate}
                clearable={false}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tx-notes">Notes (optional)</Label>
              <Input
                id="tx-notes"
                placeholder="Extra context…"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                autoComplete="off"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={createTransaction.isPending}>
              {createTransaction.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  <PlusIcon className="size-4" />
                  {type === 'EXPENSE' ? 'Record expense' : 'Add income'}
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
