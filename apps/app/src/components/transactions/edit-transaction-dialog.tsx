'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@budgetcap/ui/components/dialog';
import { toast } from '@budgetcap/ui/components/toast';
import { useState } from 'react';
import {
  RecurringField,
  useRecurring,
} from '@/components/transactions/recurring-field';
import { TransactionFormFields } from '@/components/transactions/transaction-form-fields';
import { useServerAccounts } from '@/hooks/use-server-accounts';
import { useServerEnvelopeSets } from '@/hooks/use-server-budget';
import { useServerCreditCards } from '@/hooks/use-server-credit-cards';
import {
  type ServerTransaction,
  useUpdateTransaction,
} from '@/hooks/use-server-transactions';
import {
  cardSourceValue,
  paymentSourceItems,
  splitPaymentSource,
} from '@/lib/credit-cards';
import { fromMinor } from '@/lib/currency';
import { toNoonIso } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import {
  transactionAmountMinor,
  transactionRoute,
  transactionTypeLabel,
} from '@/lib/transactions';

const NONE = 'none';

/**
 * Edits a transaction's amount, payee, date and notes, plus its account or
 * credit card, envelope and monthly repeat for income and expenses. Transfer endpoints stay
 * as recorded, and copies made by a repeat cannot repeat themselves.
 */
export function EditTransactionDialog({
  transaction,
  onOpenChange,
}: {
  transaction: ServerTransaction | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={transaction !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        {transaction && (
          <EditTransactionForm
            key={transaction.id}
            transaction={transaction}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function EditTransactionForm({
  transaction,
  onDone,
}: {
  transaction: ServerTransaction;
  onDone: () => void;
}) {
  const updateTransaction = useUpdateTransaction();
  const accountsQuery = useServerAccounts();
  const cardsQuery = useServerCreditCards();
  const envelopeSetsQuery = useServerEnvelopeSets();
  const isTransfer = transaction.type === 'TRANSFER';

  const [amount, setAmount] = useState(fromMinor(transaction.amountMinor));
  const [payee, setPayee] = useState(transaction.payee ?? '');
  const [date, setDate] = useState(transaction.date.slice(0, 10));
  const [notes, setNotes] = useState(transaction.notes ?? '');
  // Holds an account id or a `card:` value from the payment-source select.
  const [accountId, setAccountId] = useState(
    transaction.creditCardId
      ? cardSourceValue(transaction.creditCardId)
      : (transaction.accountId ?? NONE),
  );
  const [envelopeId, setEnvelopeId] = useState(transaction.envelopeId ?? NONE);
  const recurring = useRecurring(date, {
    repeat: transaction.isRecurring,
    day: transaction.recurringDayOfMonth,
  });
  // Copies made by a repeat stay plain; the original carries the schedule.
  const canRepeat = !isTransfer && !transaction.recurringParentId;

  const accountItems = [
    { value: NONE, label: 'No account' },
    // Inactive accounts and cards are offered only when already on the transaction.
    ...paymentSourceItems(
      (accountsQuery.data ?? [])
        .filter(
          (account) => account.isActive || account.id === transaction.accountId,
        )
        .map((account) => ({ id: account.id, label: account.name })),
      (cardsQuery.data ?? []).filter(
        (card) => card.isActive || card.id === transaction.creditCardId,
      ),
    ),
  ];
  const source = splitPaymentSource(accountId === NONE ? '' : accountId);
  const envelopeItems = [
    { value: NONE, label: 'Uncategorised' },
    ...(envelopeSetsQuery.data ?? [])
      .flatMap((set) => set.envelopes)
      .filter(
        (envelope) =>
          !envelope.isArchived || envelope.id === transaction.envelopeId,
      )
      .map((envelope) => ({ value: envelope.id, label: envelope.name })),
  ];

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

    updateTransaction.mutate(
      {
        id: transaction.id,
        type: transaction.type,
        amountMinor,
        date: toNoonIso(date),
        payee: payee.trim() || null,
        notes: notes.trim() || null,
        accountId: isTransfer ? transaction.accountId : source.accountId,
        toAccountId: transaction.toAccountId,
        creditCardId: isTransfer
          ? transaction.creditCardId
          : source.creditCardId,
        envelopeId: isTransfer
          ? transaction.envelopeId
          : envelopeId === NONE
            ? null
            : envelopeId,
        toEnvelopeId: transaction.toEnvelopeId,
        ...recurring.payload,
      },
      {
        onSuccess: () => {
          toast.add({ title: 'Transaction updated' });
          onDone();
        },
        onError: (error) => {
          toast.add({
            title: 'Could not update the transaction',
            description: errorMessage(error),
          });
        },
      },
    );
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>
          Edit {transactionTypeLabel[transaction.type].toLowerCase()}
        </DialogTitle>
        <DialogDescription>
          {isTransfer
            ? `Moves money ${transactionRoute(transaction)}.`
            : 'Changes apply to balances and the budget straight away.'}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="space-y-4">
        <TransactionFormFields
          idPrefix="edit-tx"
          values={{ amount, payee, accountId, envelopeId, date, notes }}
          onChange={(patch) => {
            if (patch.amount !== undefined) setAmount(patch.amount);
            if (patch.payee !== undefined) setPayee(patch.payee);
            if (patch.accountId !== undefined) setAccountId(patch.accountId);
            if (patch.envelopeId !== undefined) setEnvelopeId(patch.envelopeId);
            if (patch.date !== undefined) setDate(patch.date);
            if (patch.notes !== undefined) setNotes(patch.notes);
          }}
          payeeLabel={transaction.type === 'INCOME' ? 'Income source' : 'Payee'}
          accountItems={accountItems}
          envelopeItems={envelopeItems}
          showRouting={!isTransfer}
        />

        {canRepeat && (
          <RecurringField idPrefix="edit-tx" {...recurring.field} />
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={updateTransaction.isPending}>
            {updateTransaction.isPending ? 'Saving…' : 'Save changes'}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
