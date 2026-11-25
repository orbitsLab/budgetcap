'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@budgetcap/ui/components/dialog';
import { Kbd } from '@budgetcap/ui/components/kbd';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { PlusIcon } from '@budgetcap/ui/icons';
import { useEffect, useMemo, useState } from 'react';
import {
  LogTransactionForm,
  type LogTransactionInitial,
} from '@/components/transfers/log-transaction-form';
import { useServerAccounts } from '@/hooks/use-server-accounts';
import { useServerBudget } from '@/hooks/use-server-budget';
import type { ServerTransaction } from '@/hooks/use-server-transactions';
import { cardSourceValue } from '@/lib/credit-cards';
import { fromMinor } from '@/lib/currency';

/** Window event that opens the dialog; `detail` holds starting values. */
const OPEN_EVENT = 'budgetcap:log-transaction';

/** Opens the log transaction dialog from anywhere, optionally prefilled. */
export function openLogTransaction(initial?: LogTransactionInitial) {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: initial ?? {} }));
}

/** Starting values that log a transaction again with today's date. */
export function repeatValues(
  transaction: ServerTransaction,
): LogTransactionInitial {
  return {
    type: transaction.type === 'INCOME' ? 'INCOME' : 'EXPENSE',
    amount: fromMinor(transaction.amountMinor),
    payee: transaction.payee ?? '',
    accountId: transaction.creditCardId
      ? cardSourceValue(transaction.creditCardId)
      : (transaction.accountId ?? undefined),
    envelopeId: transaction.envelopeId ?? undefined,
  };
}

/** Whether a key press happened while the user was typing somewhere. */
function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) ||
    target.closest('[role="dialog"], [role="listbox"], [role="menu"]') !== null
  );
}

/**
 * App-wide dialog for logging an expense or income. Opens with the `N` key,
 * the header button or {@link openLogTransaction}.
 */
export function LogTransactionDialog() {
  const [initial, setInitial] = useState<LogTransactionInitial | null>(null);
  // A new key per opening so the form starts fresh each time.
  const [openCount, setOpenCount] = useState(0);

  useEffect(() => {
    function open(event: Event) {
      setInitial((event as CustomEvent<LogTransactionInitial>).detail ?? {});
      setOpenCount((count) => count + 1);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.key.toLowerCase() !== 'n' ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isTyping(event.target)
      ) {
        return;
      }
      event.preventDefault();
      openLogTransaction();
    }
    window.addEventListener(OPEN_EVENT, open);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener(OPEN_EVENT, open);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <Dialog
      open={initial !== null}
      onOpenChange={(open) => !open && setInitial(null)}
    >
      <DialogContent className="gap-0 p-0 sm:max-w-xl" showCloseButton={false}>
        <DialogTitle className="sr-only">Log transaction</DialogTitle>
        {initial && (
          <DialogForm
            key={openCount}
            initial={initial}
            onClose={() => setInitial(null)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

const dialogFieldSkeletons = [
  'amount',
  'payee',
  'account',
  'envelope',
  'date',
  'notes',
];

function DialogForm({
  initial,
  onClose,
}: {
  initial: LogTransactionInitial;
  onClose: () => void;
}) {
  const accountsQuery = useServerAccounts();
  const budgetQuery = useServerBudget();
  const envelopes = useMemo(
    () =>
      (budgetQuery.data ?? [])
        .flatMap((set) => set.envelopes)
        .filter((envelope) => !envelope.isArchived),
    [budgetQuery.data],
  );

  if (accountsQuery.isPending || budgetQuery.isPending) {
    return (
      <div className="space-y-5 p-4" aria-hidden="true">
        <Skeleton className="h-8 w-full rounded-lg" />
        <div className="grid gap-4 sm:grid-cols-2">
          {dialogFieldSkeletons.map((key) => (
            <div key={key} className="space-y-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </div>
        <Skeleton className="ml-auto h-8 w-36" />
      </div>
    );
  }

  return (
    <LogTransactionForm
      accounts={(accountsQuery.data ?? []).filter(
        (account) => account.isActive,
      )}
      envelopes={envelopes}
      initial={initial}
      onSaved={onClose}
      onCancel={onClose}
      autoFocus
      className="bg-transparent ring-0"
    />
  );
}

/** Header button that opens the log transaction dialog. */
export function LogTransactionTrigger() {
  return (
    <Button
      size="sm"
      onClick={() => openLogTransaction()}
      aria-label="Log transaction"
      aria-keyshortcuts="N"
    >
      <PlusIcon className="size-4" />
      <span className="hidden sm:inline">Log</span>
      <Kbd className="hidden bg-primary-foreground/15 text-primary-foreground sm:inline-flex">
        N
      </Kbd>
    </Button>
  );
}
