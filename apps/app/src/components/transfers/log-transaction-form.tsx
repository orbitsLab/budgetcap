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
  RecurringField,
  useRecurring,
} from '@/components/transactions/recurring-field';
import {
  TransactionFormFields,
  type TransactionFormValues,
} from '@/components/transactions/transaction-form-fields';
import type { ServerAccount } from '@/hooks/use-server-accounts';
import type { ServerEnvelope } from '@/hooks/use-server-budget';
import {
  type ServerCreditCard,
  useServerCreditCards,
} from '@/hooks/use-server-credit-cards';
import {
  type ServerTransaction,
  useCreateTransaction,
  useServerTransactions,
} from '@/hooks/use-server-transactions';
import {
  cardSourceValue,
  cardUsage,
  HEALTHY_USAGE_PERCENT,
  paymentSourceItems,
  splitPaymentSource,
} from '@/lib/credit-cards';
import { formatCurrency, getLocale } from '@/lib/currency';
import { todayInputValue, toNoonIso } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { transactionAmountMinor } from '@/lib/transactions';

type TransactionType = 'EXPENSE' | 'INCOME';

/** Recent transactions scanned for payee suggestions; one API page. */
const PAYEE_HISTORY_LIMIT = 200;

/** Values a log form can start with, e.g. when repeating a transaction. */
export interface LogTransactionInitial {
  type?: TransactionType;
  amount?: string;
  payee?: string;
  /** Account id, or a `card:` value to pay by credit card. */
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
  /** Account id, or a `card:` value when it was paid by credit card. */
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
      accountId: transaction.creditCardId
        ? cardSourceValue(transaction.creditCardId)
        : transaction.accountId,
    });
  }
  return memory;
}

/**
 * Envelope and account or card to fill from a remembered payee of the same
 * type, skipping fields the user already chose and records that no longer
 * exist. `payee` is the remembered name when anything was filled, otherwise
 * null.
 */
function payeeAutofill(
  memory: PayeeMemory | undefined,
  {
    type,
    touched,
    envelopes,
    sourceValues,
  }: {
    type: TransactionType;
    touched: { account: boolean; envelope: boolean };
    envelopes: ServerEnvelope[];
    /** Values of the account-or-card select. */
    sourceValues: string[];
  },
): { envelopeId?: string; accountId?: string; payee: string | null } {
  if (!memory || memory.type !== type) return { payee: null };
  const envelopeId =
    memory.type === 'EXPENSE' &&
    !touched.envelope &&
    envelopes.some((envelope) => envelope.id === memory.envelopeId)
      ? (memory.envelopeId ?? undefined)
      : undefined;
  const accountId =
    !touched.account &&
    memory.accountId &&
    sourceValues.includes(memory.accountId)
      ? memory.accountId
      : undefined;
  return {
    envelopeId,
    accountId,
    payee: envelopeId || accountId ? memory.payee : null,
  };
}

/**
 * Warnings for an expense that overspends its envelope, overdraws its account,
 * or pushes a credit card over its limit or past healthy usage. Saving is
 * still allowed.
 */
function expenseWarnings(
  type: TransactionType,
  amountMinor: number,
  envelope: ServerEnvelope | undefined,
  account: ServerAccount | undefined,
  card: ServerCreditCard | undefined,
): string[] {
  const warnings: string[] = [];
  if (type !== 'EXPENSE' || amountMinor <= 0) return warnings;
  if (envelope && amountMinor > envelope.availableMinor) {
    const over = amountMinor - Math.max(envelope.availableMinor, 0);
    warnings.push(
      `This puts ${envelope.name} ${formatCurrency(over)} over. You can cover it from another envelope on the Budget page.`,
    );
  }
  if (account && account.balanceMinor - amountMinor < 0) {
    warnings.push(
      `This takes ${account.name} to ${formatCurrency(account.balanceMinor - amountMinor)}.`,
    );
  }
  if (card) {
    const owedMinor = card.owedMinor + amountMinor;
    const after = cardUsage({ ...card, owedMinor });
    if (owedMinor > card.creditLimitMinor) {
      warnings.push(
        `This goes ${formatCurrency(owedMinor - card.creditLimitMinor)} over the ${card.name} limit. The card may be declined or charged an over-limit fee.`,
      );
    } else if (after.band !== 'good') {
      warnings.push(
        `This uses ${Math.round(after.percent)}% of the ${card.name} limit. Above ${HEALTHY_USAGE_PERCENT}% can lower your credit score.`,
      );
    }
  }
  return warnings;
}

/** Form text that differs between logging an expense and recording income. */
const typeCopy = {
  EXPENSE: {
    title: 'Log an expense',
    description: 'Deducts money from the account and envelope.',
    payeeLabel: 'Merchant or payee',
    payeePlaceholder: 'Grocery store…',
    submit: 'Record expense',
    saved: 'Expense recorded',
  },
  INCOME: {
    title: 'Record income',
    description: 'Adds money to the household account.',
    payeeLabel: 'Income source',
    payeePlaceholder: 'Salary…',
    submit: 'Add income',
    saved: 'Income added',
  },
} as const;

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
  const allCards = useServerCreditCards().data;
  const cards = useMemo(
    () => (allCards ?? []).filter((card) => card.isActive),
    [allCards],
  );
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
  const recurring = useRecurring(date);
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
        .sort((a, b) => a.localeCompare(b, getLocale())),
    [payeeMemory, type],
  );

  const accountItems = paymentSourceItems(
    accounts.map((account) => ({
      id: account.id,
      label: `${account.name} (${formatCurrency(account.balanceMinor)})`,
    })),
    cards,
  );
  const source = splitPaymentSource(accountId);
  const envelopeItems = envelopes.map((envelope) => ({
    value: envelope.id,
    label: `${envelope.name} (${formatCurrency(envelope.availableMinor)} left)`,
  }));

  const warnings = expenseWarnings(
    type,
    transactionAmountMinor(amount) ?? 0,
    envelopes.find((item) => item.id === envelopeId),
    accounts.find((item) => item.id === source.accountId),
    cards.find((item) => item.id === source.creditCardId),
  );

  function changePayee(value: string) {
    setPayee(value);
    const fill = payeeAutofill(payeeMemory.get(value.trim().toLowerCase()), {
      type,
      touched,
      envelopes,
      sourceValues: accountItems.map((item) => item.value),
    });
    if (fill.envelopeId) setEnvelopeId(fill.envelopeId);
    if (fill.accountId) setAccountId(fill.accountId);
    setFilledFrom(fill.payee);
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
    const amountMinor = transactionAmountMinor(amount);

    if (!amountMinor) {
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
        amountMinor,
        payee: payee.trim(),
        accountId: source.accountId ?? undefined,
        creditCardId: source.creditCardId ?? undefined,
        envelopeId: type === 'EXPENSE' ? envelopeId || undefined : undefined,
        date: toNoonIso(date),
        notes: notes.trim() || undefined,
        ...recurring.payload,
      },
      {
        onSuccess: () => {
          toast.add({
            title: typeCopy[type].saved,
            description: `${formatCurrency(amountMinor)} for ${payee.trim()}.`,
          });
          setAmount('');
          setPayee('');
          setNotes('');
          recurring.reset();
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
              {typeCopy[type].title}
            </CardTitle>
            <CardDescription>{typeCopy[type].description}</CardDescription>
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
            payeeLabel={typeCopy[type].payeeLabel}
            payeePlaceholder={typeCopy[type].payeePlaceholder}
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

          <RecurringField idPrefix="tx" {...recurring.field} />

          {warnings.length > 0 && (
            <div
              className="space-y-1 rounded-lg bg-destructive/10 p-3 text-xs text-destructive"
              aria-live="polite"
            >
              {warnings.map((warning) => (
                <p key={warning}>{warning}</p>
              ))}
            </div>
          )}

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
                  {typeCopy[type].submit}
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
