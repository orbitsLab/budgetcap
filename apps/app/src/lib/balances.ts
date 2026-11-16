import type { ServerAccount } from '@/hooks/use-server-accounts';
import type { ServerTransaction } from '@/hooks/use-server-transactions';
import { currentMonthKey, type MonthKey, shiftMonthKey } from '@/lib/dates';

export interface MonthBalance {
  month: MonthKey;
  balance: number;
}

/** How much a transaction changes one account's balance, in paise. */
function balanceEffect(
  transaction: ServerTransaction,
  accountId: string,
): number {
  if (transaction.type === 'INCOME' && transaction.accountId === accountId) {
    return transaction.amountInPaise;
  }
  if (transaction.type === 'EXPENSE' && transaction.accountId === accountId) {
    return -transaction.amountInPaise;
  }
  if (transaction.type === 'TRANSFER') {
    if (transaction.accountId === accountId) return -transaction.amountInPaise;
    if (transaction.toAccountId === accountId) return transaction.amountInPaise;
  }
  return 0;
}

/**
 * Month-end balances for the last `count` months, ending with the current
 * balance. Earlier months are worked back from today's balance, so the line
 * always ends on the figure the account shows.
 */
export function monthEndBalances(
  account: Pick<ServerAccount, 'id' | 'balanceInPaise'>,
  transactions: ServerTransaction[],
  count = 6,
): MonthBalance[] {
  const thisMonth = currentMonthKey();
  const months = Array.from({ length: count }, (_, index) =>
    shiftMonthKey(thisMonth, index - count + 1),
  );

  // Net change per month, so each earlier month-end subtracts what followed.
  const changeByMonth = new Map<string, number>();
  for (const transaction of transactions) {
    const effect = balanceEffect(transaction, account.id);
    if (effect === 0) continue;
    const month = transaction.date.slice(0, 7);
    changeByMonth.set(month, (changeByMonth.get(month) ?? 0) + effect);
  }

  const balances: MonthBalance[] = [];
  let balance = account.balanceInPaise;
  for (let index = months.length - 1; index >= 0; index -= 1) {
    const month = months[index];
    balances.unshift({ month, balance });
    balance -= changeByMonth.get(month) ?? 0;
  }
  return balances;
}

export interface AccountActivity {
  /** Money into the account this month: income and transfers in. */
  monthInPaise: number;
  /** Money out of the account this month: expenses and transfers out. */
  monthOutPaise: number;
  /** Date of the most recent transaction, or null when there are none. */
  lastDate: string | null;
  /** Every transaction that touches the account. */
  count: number;
}

/** This month's money in and out of one account, plus its overall activity. */
export function accountActivity(
  account: Pick<ServerAccount, 'id'>,
  transactions: ServerTransaction[],
): AccountActivity {
  const thisMonth = currentMonthKey();
  const now = new Date().toISOString();
  const activity: AccountActivity = {
    monthInPaise: 0,
    monthOutPaise: 0,
    lastDate: null,
    count: 0,
  };

  for (const transaction of transactions) {
    const effect = balanceEffect(transaction, account.id);
    if (effect === 0) continue;
    activity.count += 1;
    const isPast = transaction.date <= now;
    if (
      isPast &&
      (!activity.lastDate || transaction.date > activity.lastDate)
    ) {
      activity.lastDate = transaction.date;
    }
    if (!transaction.date.startsWith(thisMonth)) continue;
    if (effect > 0) activity.monthInPaise += effect;
    else activity.monthOutPaise -= effect;
  }
  return activity;
}
