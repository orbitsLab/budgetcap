'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { ChevronRightIcon } from '@budgetcap/ui/icons';
import Link from 'next/link';
import { ListSkeleton } from '@/components/list-skeleton';
import { useServerTransactions } from '@/hooks/use-server-transactions';
import { formatCurrency } from '@/lib/currency';
import {
  formatTransactionDate,
  transactionNotes,
  transactionRoute,
} from '@/lib/transactions';
import type { MoveKind } from './move-money-form';

const LIMIT = 5;
/** Most recent transactions scanned for transfers; one API page. */
const SCAN_LIMIT = 200;

/** The latest transfers between envelopes or between accounts. */
export function RecentMoves({ kind }: { kind: MoveKind }) {
  const { data, isPending } = useServerTransactions({ limit: SCAN_LIMIT });
  const moves = (data ?? [])
    .filter(
      (transaction) =>
        transaction.type === 'TRANSFER' &&
        (kind === 'envelope'
          ? transaction.envelopeId && transaction.toEnvelopeId
          : transaction.accountId && transaction.toAccountId),
    )
    .slice(0, LIMIT);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base font-medium">Recent moves</CardTitle>
        <Link
          href="/app/transactions?type=TRANSFER"
          className="inline-flex items-center gap-0.5 rounded-sm text-xs text-accent-foreground hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          All transfers
          <ChevronRightIcon className="size-3.5" />
        </Link>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <ListSkeleton rows={3} />
        ) : moves.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No {kind === 'envelope' ? 'envelope' : 'account'} transfers yet.
          </p>
        ) : (
          <ul className="divide-y">
            {moves.map((move) => {
              const notes = transactionNotes(move);
              return (
                <li
                  key={move.id}
                  className="flex items-center justify-between gap-4 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      {transactionRoute(move)}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {formatTransactionDate(move.date, true)}
                      {notes ? ` · ${notes}` : ''}
                    </p>
                  </div>
                  <span className="shrink-0 font-medium tabular-nums">
                    {formatCurrency(move.amountMinor)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
