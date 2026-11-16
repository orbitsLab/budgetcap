'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { toast } from '@budgetcap/ui/components/toast';
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  Loader2,
  PlusIcon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { useMemo, useState } from 'react';
import {
  TransactionFormFields,
  type TransactionFormValues,
} from '@/components/transactions/transaction-form-fields';
import type { ServerAccount } from '@/hooks/use-server-accounts';
import type { ServerEnvelope } from '@/hooks/use-server-budget';
import {
  type ServerTransaction,
  useCreateTransaction,
  useServerTransactions,
} from '@/hooks/use-server-transactions';
import { formatCurrency } from '@/lib/currency';
import { todayInputValue, toNoonIso } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { transactionAmountInPaise } from '@/lib/transactions';

type TransactionType = 'EXPENSE' | 'INCOME';

/** Recent transactions scanned for payee suggestions; one API page. */
const PAYEE_HISTORY_LIMIT = 200;

/** Values a log form can start with, e.g. when repeating a transaction. */
export interface LogTransactionInitial {
  type?: TransactionType;
  amount?: string;
  payee?: string;
  accountId?: string;
  envelopeId?: string;
  notes?: string;
}

/** An envelope chosen outside the form; `nonce` changes on every pick. */
export interface EnvelopePick {
  id: string;
  nonce: number;
}

/** What was used the last time a payee appeared, newest transaction first. */
interface PayeeMemory {
  payee: string;
  type: TransactionType;
  envelopeId: string | null;
  accountId: string | null;
}

/** The latest envelope and account per payee, keyed by lower-case payee. */
function buildPayeeMemory(
  transactions: ServerTransaction[],
): Map<string, PayeeMemory> {
  const memory = new Map<string, PayeeMemory>();
  for (const transaction of transactions) {
    if (transaction.type === 'TRANSFER' || !transaction.payee) continue;
    const key = transaction.payee.trim().toLowerCase();
    if (memory.has(key)) continue;
    memory.set(key, {
      payee: transaction.payee.trim(),
      type: transaction.type,
      envelopeId: transaction.envelopeId,
      accountId: transaction.accountId,
    });
  }
  return memory;
}

/**
 * Envelope and account to fill from a remembered payee, skipping fields the
 * user already chose and records that no longer exist.
 */
function payeeAutofill(
  memory: PayeeMemory,
  {
    touched,
    envelopes,
    accounts,
  }: {
    touched: { account: boolean; envelope: boolean };
    envelopes: ServerEnvelope[];
    accounts: ServerAccount[];
  },
): { envelopeId?: string; accountId?: string } {
  const envelopeId =
    memory.type === 'EXPENSE' &&
    !touched.envelope &&
    envelopes.some((envelope) => envelope.id === memory.envelopeId)
      ? (memory.envelopeId ?? undefined)
      : undefined;
  const accountId =
    !touched.account &&
    accounts.some((account) => account.id === memory.accountId)
      ? (memory.accountId ?? undefined)
      : undefined;
  return { envelopeId, accountId };
}

/**
 * Logs an expense or income. Typing a known payee suggests it and fills the
 * envelope and account used last time, unless the user already chose them.
 */
export function LogTransactionForm({
  accounts,
  envelopes,
  initial,
  envelopePick,
  onSaved,
  onCancel,
  autoFocus = false,
  className,
}: {
  accounts: ServerAccount[];
  envelopes: ServerEnvelope[];
  initial?: LogTransactionInitial;
  envelopePick?: EnvelopePick | null;
  onSaved?: () => void;
  /** Shows a Cancel button next to the submit button. */
  onCancel?: () => void;
  /** Focuses the amount field on mount. */
  autoFocus?: boolean;
  className?: string;
}) {
  const createTransaction = useCreateTransaction();
  const transactionsQuery = useServerTransactions({
    limit: PAYEE_HISTORY_LIMIT,
  });
  const [type, setType] = useState<TransactionType>(initial?.type ?? 'EXPENSE');
  const [amount, setAmount] = useState(initial?.amount ?? '');
  const [payee, setPayee] = useState(initial?.payee ?? '');
  const [accountId, setAccountId] = useState(
    () =>
      initial?.accountId ??
      accounts.find((account) => account.isDefault)?.id ??
      '',
  );
  const [envelopeId, setEnvelopeId] = useState(initial?.envelopeId ?? '');
  const [date, setDate] = useState(todayInputValue);
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [touched, setTouched] = useState({
    account: initial?.accountId !== undefined,
    envelope: initial?.envelopeId !== undefined,
  });
  const [filledFrom, setFilledFrom] = useState<string | null>(null);

  // Apply an envelope picked outside the form, once per pick.
  const [appliedPick, setAppliedPick] = useState(envelopePick?.nonce);
  if (envelopePick && envelopePick.nonce !== appliedPick) {
    setAppliedPick(envelopePick.nonce);
    setType('EXPENSE');
    setEnvelopeId(envelopePick.id);
    setTouched((current) => ({ ...current, envelope: true }));
    setFilledFrom(null);
  }

  const payeeMemory = useMemo(
    () => buildPayeeMemory(transactionsQuery.data ?? []),
    [transactionsQuery.data],
  );

  const suggestions = useMemo(
    () =>
      Array.from(payeeMemory.values())
        .filter((memory) => memory.type === type)
        .map((memory) => memory.payee)
        .sort((a, b) => a.localeCompare(b, 'en-IN')),
    [payeeMemory, type],
  );

  const accountItems = accounts.map((account) => ({
    value: account.id,
    label: `${account.name} (${formatCurrency(account.balanceInPaise)})`,
  }));
  const envelopeItems = envelopes.map((envelope) => ({
    value: envelope.id,
    label: `${envelope.name} (${formatCurrency(envelope.availablePaise)} left)`,
  }));

  function changePayee(value: string) {
    setPayee(value);
    const memory = payeeMemory.get(value.trim().toLowerCase());
    const fill =
      memory?.type === type
        ? payeeAutofill(memory, { touched, envelopes, accounts })
        : {};
    if (fill.envelopeId) setEnvelopeId(fill.envelopeId);
    if (fill.accountId) setAccountId(fill.accountId);
    setFilledFrom(
      memory && (fill.envelopeId || fill.accountId) ? memory.payee : null,
    );
  }

  function applyFieldPatch(patch: Partial<TransactionFormValues>) {
    if (patch.amount !== undefined) setAmount(patch.amount);
    if (patch.payee !== undefined) setPayee(patch.payee);
    if (patch.accountId !== undefined) {
      setAccountId(patch.accountId);
      setTouched((current) => ({ ...current, account: true }));
    }
    if (patch.envelopeId !== undefined) {
      setEnvelopeId(patch.envelopeId);
      setTouched((current) => ({ ...current, envelope: true }));
      setFilledFrom(null);
    }
    if (patch.date !== undefined) setDate(patch.date);
    if (patch.notes !== undefined) setNotes(patch.notes);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const amountInPaise = transactionAmountInPaise(amount);

    if (!amountInPaise) {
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
        amountInPaise,
        payee: payee.trim(),
        accountId: accountId || undefined,
        envelopeId: type === 'EXPENSE' ? envelopeId || undefined : undefined,
        date: toNoonIso(date),
        notes: notes.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.add({
            title: type === 'EXPENSE' ? 'Expense recorded' : 'Income added',
            description: `${formatCurrency(amountInPaise)} for ${payee.trim()}.`,
          });
          setAmount('');
          setPayee('');
          setNotes('');
          setFilledFrom(null);
          setTouched({ account: false, envelope: false });
          onSaved?.();
        },
        onError: (error) => {
          toast.add({
            title: 'Could not save the transaction',
            description: errorMessage(error),
          });
        },
      },
    );
  }

  return (
    <Card className={cn('lg:col-span-2', className)}>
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

          <TypeToggle value={type} onChange={setType} />
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <TransactionFormFields
            idPrefix="tx"
            values={{ amount, payee, accountId, envelopeId, date, notes }}
            onChange={applyFieldPatch}
            onPayeeChange={changePayee}
            payeeLabel={
              type === 'EXPENSE' ? 'Merchant or payee' : 'Income source'
            }
            payeePlaceholder={type === 'EXPENSE' ? 'Grocery store…' : 'Salary…'}
            suggestions={suggestions}
            accountItems={accountItems}
            envelopeItems={envelopeItems}
            showEnvelope={type === 'EXPENSE'}
            envelopeHint={
              filledFrom
                ? `Same as your last ${filledFrom} expense.`
                : undefined
            }
            autoFocus={autoFocus}
          />

          <div className="flex justify-end gap-2 pt-2">
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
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

/** Expense / income switch shown in the form header. */
function TypeToggle({
  value,
  onChange,
}: {
  value: TransactionType;
  onChange: (value: TransactionType) => void;
}) {
  const options = [
    { value: 'EXPENSE', label: 'Expense', icon: ArrowUpRightIcon },
    { value: 'INCOME', label: 'Income', icon: ArrowDownLeftIcon },
  ] as const;

  return (
    <div className="grid w-full grid-cols-2 rounded-lg bg-muted p-1 sm:flex sm:w-auto">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={cn(
            'flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium sm:py-1.5 sm:text-xs transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
            value === option.value
              ? 'bg-background text-accent-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          <option.icon className="size-3.5" />
          {option.label}
        </button>
      ))}
    </div>
  );
}
