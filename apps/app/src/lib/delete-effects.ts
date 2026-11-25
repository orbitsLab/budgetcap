import type { ServerTransaction } from '@/hooks/use-server-transactions';

/** "1 transaction", "3 transactions". */
export function transactionCount(count: number): string {
  return `${count} ${count === 1 ? 'transaction' : 'transactions'}`;
}

/** What else changes when an account is deleted with its transactions. */
export function accountDeleteEffects(
  name: string,
  accountId: string,
  transactions: ServerTransaction[],
): string[] {
  const transfers = transactions.filter(
    (t) =>
      t.type === 'TRANSFER' &&
      (t.creditCardId !== null ||
        (t.toAccountId !== null && t.toAccountId !== accountId) ||
        (t.toAccountId === accountId && t.accountId !== accountId)),
  ).length;
  const fromEnvelopes = transactions.filter(
    (t) => t.type === 'EXPENSE' && t.envelopeId !== null,
  ).length;

  return [
    `This permanently deletes ${name} and its ${transactionCount(transactions.length)}.`,
    ...(transfers
      ? [
          `${transfers} of them moved money to or from other accounts or cards. Those balances change.`,
        ]
      : []),
    ...(fromEnvelopes
      ? [
          `${fromEnvelopes} of them ${fromEnvelopes === 1 ? 'was' : 'were'} spent from envelopes. Those envelopes get the money back.`,
        ]
      : []),
  ];
}

/** What else changes when a card is deleted with its transactions. */
export function cardDeleteEffects(
  name: string,
  transactions: ServerTransaction[],
): string[] {
  const payments = transactions.filter((t) => t.type === 'TRANSFER').length;
  const fromEnvelopes = transactions.filter(
    (t) => t.type === 'EXPENSE' && t.envelopeId !== null,
  ).length;

  return [
    `This permanently deletes ${name} and its ${transactionCount(transactions.length)}.`,
    ...(payments
      ? [
          `${payments} of them paid this card from an account. Those accounts get the money back.`,
        ]
      : []),
    ...(fromEnvelopes
      ? [
          `${fromEnvelopes} of them ${fromEnvelopes === 1 ? 'was' : 'were'} spent from envelopes. Those envelopes get the money back.`,
        ]
      : []),
  ];
}

/**
 * Counts the transactions of a group of envelopes that reach outside it: moves
 * with other envelopes, and spending or income through an account or card.
 */
function envelopeLinks(
  envelopeIds: Set<string>,
  transactions: ServerTransaction[],
) {
  const moves = transactions.filter(
    (t) =>
      t.type === 'TRANSFER' &&
      !(
        t.envelopeId !== null &&
        envelopeIds.has(t.envelopeId) &&
        t.toEnvelopeId !== null &&
        envelopeIds.has(t.toEnvelopeId)
      ),
  ).length;
  const paid = transactions.filter(
    (t) =>
      t.type !== 'TRANSFER' &&
      (t.accountId !== null || t.creditCardId !== null),
  ).length;

  return [
    ...(moves
      ? [
          `${moves} of them moved money with other envelopes. Those envelopes change.`,
        ]
      : []),
    ...(paid
      ? [`${paid} of them used an account or card. Those balances change.`]
      : []),
  ];
}

/** What else changes when an envelope or goal is deleted with its transactions. */
export function envelopeDeleteEffects(
  name: string,
  envelopeId: string,
  transactions: ServerTransaction[],
): string[] {
  return [
    `This permanently deletes ${name}, its ${transactionCount(transactions.length)} and the money budgeted to it in every month.`,
    ...envelopeLinks(new Set([envelopeId]), transactions),
  ];
}

/** What else changes when an envelope set is deleted with its transactions. */
export function setDeleteEffects(
  name: string,
  envelopeIds: Set<string>,
  transactions: ServerTransaction[],
): string[] {
  const envelopes = `${envelopeIds.size} ${envelopeIds.size === 1 ? 'envelope' : 'envelopes'}`;

  return [
    `This permanently deletes ${name}, its ${envelopes}, their ${transactionCount(transactions.length)} and the money budgeted to them in every month.`,
    ...envelopeLinks(envelopeIds, transactions),
  ];
}
