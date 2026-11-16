import type { ServerTransaction } from '@/hooks/use-server-transactions';
import { formatCurrency, toPaise } from '@/lib/currency';

type TransactionLike = Pick<
  ServerTransaction,
  | 'type'
  | 'payee'
  | 'notes'
  | 'amountInPaise'
  | 'isRecurring'
  | 'recurringParentId'
  | 'envelope'
  | 'toEnvelope'
  | 'account'
  | 'toAccount'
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
  return `${prefix}${formatCurrency(transaction.amountInPaise)}`;
}

/** Where the money moved: `source → destination`, or the single envelope/account. */
export function transactionRoute(transaction: TransactionLike): string {
  if (transaction.envelope && transaction.toEnvelope) {
    return `${transaction.envelope.name} → ${transaction.toEnvelope.name}`;
  }
  if (transaction.account && transaction.toAccount) {
    return `${transaction.account.name} → ${transaction.toAccount.name}`;
  }
  return (
    transaction.envelope?.name ??
    transaction.toEnvelope?.name ??
    transaction.account?.name ??
    transaction.toAccount?.name ??
    '—'
  );
}

const shortDate = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
});
const fullDate = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

/** `16 Nov`, or `16 Nov 2026` with `withYear`. */
export function formatTransactionDate(
  date: string | Date,
  withYear = false,
): string {
  return (withYear ? fullDate : shortDate).format(new Date(date));
}

/** Amount in paise when the typed value is positive, otherwise `null`. */
export function transactionAmountInPaise(amount: string): number | null {
  const paise = toPaise(amount);
  return Number.isFinite(paise) && paise > 0 ? paise : null;
}
