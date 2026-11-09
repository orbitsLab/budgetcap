'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { Input } from '@budgetcap/ui/components/input';
import { Label } from '@budgetcap/ui/components/label';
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

type TransactionType = 'EXPENSE' | 'INCOME';

interface LogTransactionFormProps {
  accounts: ServerAccount[];
  envelopes: ServerEnvelope[];
}

export function LogTransactionForm({
  accounts,
  envelopes,
}: LogTransactionFormProps) {
  const createTxMutation = useCreateTransaction();
  const [txType, setTxType] = useState<TransactionType>('EXPENSE');
  const [amount, setAmount] = useState('');
  const [payee, setPayee] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [selectedEnvelopeId, setSelectedEnvelopeId] = useState<string>('');
  const [date, setDate] = useState(
    () => new Date().toISOString().split('T')[0],
  );
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function validateInput(): number | null {
    const numAmount = Number.parseFloat(amount);
    if (!numAmount || numAmount <= 0) {
      toast.add({
        title: 'Invalid Amount',
        description: 'Please enter a valid positive amount.',
      });
      return null;
    }
    if (!payee.trim()) {
      toast.add({
        title: 'Missing Payee',
        description: 'Please specify the payee or source.',
      });
      return null;
    }
    return numAmount;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numAmount = validateInput();
    if (!numAmount) return;

    setIsSubmitting(true);
    try {
      await createTxMutation.mutateAsync({
        type: txType,
        amountInPaise: Math.round(numAmount * 100),
        payee: payee.trim(),
        accountId: selectedAccountId || undefined,
        envelopeId:
          txType === 'EXPENSE' ? selectedEnvelopeId || undefined : undefined,
        date: new Date(date).toISOString(),
        notes: notes.trim() || undefined,
      });

      toast.add({
        title: txType === 'EXPENSE' ? 'Expense Recorded' : 'Income Added',
        description: `Successfully logged ₹${numAmount.toLocaleString()} for ${payee}.`,
      });

      setAmount('');
      setPayee('');
      setNotes('');
    } catch (err: unknown) {
      toast.add({
        title: 'Error logging transaction',
        description:
          err instanceof Error ? err.message : 'Please check your connection.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">
              {txType === 'EXPENSE' ? 'Log an Expense' : 'Record Income'}
            </CardTitle>
            <CardDescription>
              {txType === 'EXPENSE'
                ? 'Deducts money from your account and envelope.'
                : 'Deposits funds to your account for zero-based allocation.'}
            </CardDescription>
          </div>

          <div className="flex rounded-lg border bg-muted/40 p-1">
            <button
              type="button"
              onClick={() => setTxType('EXPENSE')}
              className={cn(
                'flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer',
                txType === 'EXPENSE'
                  ? 'bg-rose-500 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <ArrowUpRightIcon className="size-3.5" /> Expense
            </button>
            <button
              type="button"
              onClick={() => setTxType('INCOME')}
              className={cn(
                'flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-md transition-all cursor-pointer',
                txType === 'INCOME'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <ArrowDownLeftIcon className="size-3.5" /> Income
            </button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="tx-amount">Amount</Label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-sm font-bold text-muted-foreground">
                  ₹
                </span>
                <Input
                  id="tx-amount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="pl-8 text-base font-semibold"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tx-payee">
                {txType === 'EXPENSE' ? 'Merchant / Payee' : 'Income Source'}
              </Label>
              <Input
                id="tx-payee"
                placeholder={
                  txType === 'EXPENSE'
                    ? 'e.g. Groceries Store, Shell'
                    : 'e.g. Employer Salary, Freelance'
                }
                value={payee}
                onChange={(e) => setPayee(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Account</Label>
              <Select
                value={selectedAccountId}
                onValueChange={(val) => setSelectedAccountId(val || '')}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Select Account" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id} className="text-xs">
                      {acc.name} (₹
                      {(acc.balanceInPaise / 100).toLocaleString()})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {txType === 'EXPENSE' && (
              <div className="space-y-1.5">
                <Label>Budget Envelope</Label>
                <Select
                  value={selectedEnvelopeId}
                  onValueChange={(val) => setSelectedEnvelopeId(val || '')}
                >
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Choose Envelope" />
                  </SelectTrigger>
                  <SelectContent>
                    {envelopes.map((env) => (
                      <SelectItem
                        key={env.id}
                        value={env.id}
                        className="text-xs"
                      >
                        {env.name} (₹
                        {(env.availablePaise / 100).toLocaleString()} left)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="tx-date">Date</Label>
              <Input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tx-notes">Notes (Optional)</Label>
              <Input
                id="tx-notes"
                placeholder="Tags or extra notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              type="submit"
              disabled={isSubmitting}
              className={cn(
                'gap-2 text-white',
                txType === 'EXPENSE'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-emerald-600 hover:bg-emerald-700',
              )}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Recording…
                </>
              ) : (
                <>
                  <PlusIcon className="size-4" />
                  {txType === 'EXPENSE' ? 'Record Expense' : 'Add Income'}
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
