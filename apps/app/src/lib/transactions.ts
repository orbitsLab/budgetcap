import type { ServerTransaction } from '@/hooks/use-server-transactions';
import { formatCurrency, getLocale, toMinor } from '@/lib/currency';

type TransactionLike = Pick<
  ServerTransaction,
  | 'type'
  | 'payee'
  | 'notes'
  | 'amountMinor'
  | 'isRecurring'
  | 'recurringParentId'
  | 'envelope'
  | 'toEnvelope'
  | 'account'
  | 'toAccount'
  | 'creditCard'
>;

export const transactionTypeLabel = {
  INCOME: 'Income',
  EXPENSE: 'Expense',
  TRANSFER: 'Transfer',
} as const;

/** Prefix the recurring job writes into the notes of generated copies. */
const RECURRING_NOTE_PREFIX = /^\[Recurring\]\s*/;

/**
 * Display name for a transaction: the payee, or for transfers without one,
 * the kind of transfer.
 */
export function transactionTitle(transaction: TransactionLike): string {
  if (transaction.payee) return transaction.payee;
  if (transaction.type === 'TRANSFER') {
    if (transaction.creditCard) return 'Card payment';
    return transaction.toEnvelope ? 'Envelope transfer' : 'Account transfer';
  }
  return transaction.envelope?.name ?? transactionTypeLabel[transaction.type];
}

/** Notes without the recurring job's `[Recurring]` prefix, or `null`. */
export function transactionNotes(transaction: TransactionLike): string | null {
  const notes = transaction.notes?.replace(RECURRING_NOTE_PREFIX, '').trim();
  return notes ? notes : null;
}

/** Whether a transaction is a recurring template or a copy generated from one. */
export function isRecurringTransaction(transaction: TransactionLike): boolean {
  return transaction.isRecurring || transaction.recurringParentId !== null;
}

/** Amount with `+` for income and `−` for expenses; transfers are unsigned. */
export function signedAmount(transaction: TransactionLike): string {
  const prefix =
    transaction.type === 'INCOME'
      ? '+'
      : transaction.type === 'EXPENSE'
        ? '−'
        : '';
  return `${prefix}${formatCurrency(transaction.amountMinor)}`;
}

/**
 * Where the money moved: `source → destination` (including an account paying
 * a card), or the single envelope, account or card.
 */
export function transactionRoute(transaction: TransactionLike): string {
  if (transaction.envelope && transaction.toEnvelope) {
    return `${transaction.envelope.name} → ${transaction.toEnvelope.name}`;
  }
  if (transaction.account && transaction.toAccount) {
    return `${transaction.account.name} → ${transaction.toAccount.name}`;
  }
  if (
    transaction.type === 'TRANSFER' &&
    transaction.account &&
    transaction.creditCard
  ) {
    return `${transaction.account.name} → ${transaction.creditCard.name}`;
  }
  return (
    transaction.envelope?.name ??
    transaction.toEnvelope?.name ??
    transaction.account?.name ??
    transaction.toAccount?.name ??
    transaction.creditCard?.name ??
    '—'
  );
}

/** `16 Nov`, or `16 Nov 2026` with `withYear`. */
export function formatTransactionDate(
  date: string | Date,
  withYear = false,
): string {
  return new Date(date).toLocaleDateString(getLocale(), {
    day: 'numeric',
    month: 'short',
    year: withYear ? 'numeric' : undefined,
  });
}

/** Amount in minor units when the typed value is positive, otherwise `null`. */
export function transactionAmountMinor(amount: string): number | null {
  const minor = toMinor(amount);
  return Number.isFinite(minor) && minor > 0 ? minor : null;
}
