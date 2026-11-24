'use client';

import { Button } from '@budgetcap/ui/components/button';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { toast } from '@budgetcap/ui/components/toast';
import { PlusIcon } from '@budgetcap/ui/icons';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import {
  openLogTransaction,
  repeatValues,
} from '@/components/log-transaction-dialog';
import { PageHeader } from '@/components/page-header';
import { SummaryCardSkeleton } from '@/components/summary-card';
import { EditTransactionDialog } from '@/components/transactions/edit-transaction-dialog';
import { TransactionActions } from '@/components/transactions/transaction-actions';
import { TransactionFilters } from '@/components/transactions/transaction-filters';
import { TransactionSummary } from '@/components/transactions/transaction-summary';
import { TransactionTable } from '@/components/transactions/transaction-table';
import { useServerAccounts } from '@/hooks/use-server-accounts';
import {
  type ServerEnvelope,
  useServerBudget,
} from '@/hooks/use-server-budget';
import { useServerCreditCards } from '@/hooks/use-server-credit-cards';
import {
  type ServerTransaction,
  useDeleteTransaction,
  useServerTransactions,
  useUpdateTransaction,
} from '@/hooks/use-server-transactions';
import {
  currencySymbol,
  formatCurrency,
  fromMinor,
  getCurrency,
} from '@/lib/currency';
import { formatMonthKey, isMonthKey, type MonthKey } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';
import { formatTransactionDate, transactionTitle } from '@/lib/transactions';
import { replaceQuery } from '@/lib/url';

type Filters = {
  search: string;
  typeFilter: string;
  monthFilter: string;
  dayFilter: string;
  envelopeFilter: string;
  accountFilter: string;
};

/** URL query keys for each filter. */
const filterParams = {
  search: 'q',
  typeFilter: 'type',
  monthFilter: 'month',
  dayFilter: 'day',
  envelopeFilter: 'envelope',
  accountFilter: 'account',
} as const satisfies Record<keyof Filters, string>;

/**
 * Quote a CSV cell. Text that a spreadsheet would run as a formula is
 * prefixed with an apostrophe.
 */
function csvCell(value: string | number | null): string {
  const text = value === null ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

function matchesSearch(
  transaction: ServerTransaction,
  rawQuery: string,
): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;

  // A number such as `1499` or `1,499.00`, with or without the currency
  // symbol, also matches amounts.
  const amountQuery = query
    .replaceAll(currencySymbol().toLowerCase(), '')
    .replace(/[,\s]/g, '');
  if (
    /^\d+(\.\d*)?$/.test(amountQuery) &&
    fromMinor(transaction.amountMinor).startsWith(amountQuery)
  ) {
    return true;
  }

  return [
    transaction.payee,
    transaction.notes,
    transaction.envelope?.name,
    transaction.toEnvelope?.name,
    transaction.account?.name,
    transaction.toAccount?.name,
    transaction.creditCard?.name,
  ].some((value) => value?.toLowerCase().includes(query));
}

function matchesFilters(
  transaction: ServerTransaction,
  filters: Filters,
): boolean {
  if (filters.typeFilter !== 'all' && transaction.type !== filters.typeFilter) {
    return false;
  }
  if (
    filters.monthFilter !== 'all' &&
    transaction.date.slice(0, 7) !== filters.monthFilter
  ) {
    return false;
  }
  if (
    filters.dayFilter !== 'all' &&
    transaction.date.slice(0, 10) !== filters.dayFilter
  ) {
    return false;
  }
  if (
    filters.envelopeFilter !== 'all' &&
    transaction.envelopeId !== filters.envelopeFilter &&
    transaction.toEnvelopeId !== filters.envelopeFilter
  ) {
    return false;
  }
  if (
    filters.accountFilter !== 'all' &&
    transaction.accountId !== filters.accountFilter &&
    transaction.toAccountId !== filters.accountFilter &&
    transaction.creditCardId !== filters.accountFilter
  ) {
    return false;
  }

  return matchesSearch(transaction, filters.search);
}

/** The type filter as a transaction type, or null for `all`. */
function transactionType(value: string): ServerTransaction['type'] | null {
  return value === 'INCOME' || value === 'EXPENSE' || value === 'TRANSFER'
    ? value
    : null;
}

/**
 * What the listed figures cover: a day, a month or `All months`, marked
 * `filtered` when search, envelope or account filters also apply. The type
 * filter is left out because the summary names the picked type itself.
 */
function filterPeriod(filters: Filters): string {
  const narrowed =
    filters.search !== '' ||
    filters.envelopeFilter !== 'all' ||
    filters.accountFilter !== 'all';
  const base =
    filters.dayFilter !== 'all'
      ? formatTransactionDate(`${filters.dayFilter}T12:00:00`, true)
      : isMonthKey(filters.monthFilter)
        ? formatMonthKey(filters.monthFilter)
        : 'All months';
  return narrowed ? `${base} · filtered` : base;
}

/**
 * Move and delete for the selected rows. Each runs on every row in parallel,
 * reports how many worked, then calls `onDone`.
 */
function useBulkActions({
  selected,
  envelopes,
  onDone,
}: {
  selected: ServerTransaction[];
  envelopes: ServerEnvelope[];
  onDone: () => void;
}) {
  const updateTransaction = useUpdateTransaction();
  const deleteTransaction = useDeleteTransaction();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  /**
   * Runs `action` on every transaction in parallel, reports how many
   * succeeded, then calls `onDone`.
   */
  async function runBulk(
    targets: ServerTransaction[],
    action: (transaction: ServerTransaction) => Promise<unknown>,
    done: (count: number) => string,
  ) {
    setIsPending(true);
    const results = await Promise.allSettled(targets.map(action));
    setIsPending(false);
    const failed = results.filter((result) => result.status === 'rejected');
    const succeeded = results.length - failed.length;
    if (succeeded > 0) toast.add({ title: done(succeeded) });
    if (failed.length > 0) {
      toast.add({
        title: `${failed.length} could not be changed`,
        description: 'Please try those again.',
      });
    }
    onDone();
  }

  /** Moves the selected expenses to `envelopeId`, keeping everything else. */
  function handleBulkMove(envelopeId: string | null) {
    const name =
      envelopes.find((envelope) => envelope.id === envelopeId)?.name ??
      'Uncategorised';
    runBulk(
      selected.filter((transaction) => transaction.type === 'EXPENSE'),
      (transaction) =>
        updateTransaction.mutateAsync({
          id: transaction.id,
          type: transaction.type,
          amountMinor: transaction.amountMinor,
          date: transaction.date,
          payee: transaction.payee,
          notes: transaction.notes,
          accountId: transaction.accountId,
          toAccountId: transaction.toAccountId,
          creditCardId: transaction.creditCardId,
          envelopeId,
          toEnvelopeId: transaction.toEnvelopeId,
          isRecurring: transaction.isRecurring,
          recurringDayOfMonth: transaction.recurringDayOfMonth,
        }),
      (count) =>
        `Moved ${count} ${count === 1 ? 'expense' : 'expenses'} to ${name}`,
    );
  }

  async function handleBulkDelete() {
    await runBulk(
      selected,
      (transaction) => deleteTransaction.mutateAsync(transaction.id),
      (count) =>
        `Deleted ${count} ${count === 1 ? 'transaction' : 'transactions'}`,
    );
    setDeleteOpen(false);
  }

  return {
    isPending,
    deleteOpen,
    setDeleteOpen,
    move: handleBulkMove,
    remove: handleBulkDelete,
  };
}

export function TransactionsPageClient() {
  const searchParams = useSearchParams();
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editing, setEditing] = useState<ServerTransaction | null>(null);
  const [deleting, setDeleting] = useState<ServerTransaction | null>(null);
  const deleteTransaction = useDeleteTransaction();

  const search = searchParams.get(filterParams.search) ?? '';
  const typeFilter = searchParams.get(filterParams.typeFilter) ?? 'all';
  const rawMonth = searchParams.get(filterParams.monthFilter);
  const monthFilter: MonthKey | 'all' = isMonthKey(rawMonth) ? rawMonth : 'all';
  const dayFilter = searchParams.get(filterParams.dayFilter) ?? 'all';
  const envelopeFilter = searchParams.get(filterParams.envelopeFilter) ?? 'all';
  const accountFilter = searchParams.get(filterParams.accountFilter) ?? 'all';

  /** Writes filters to the URL without a navigation, so views can be shared. */
  function setFilters(changes: Partial<Filters>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      const param = filterParams[key as keyof Filters];
      if (!value || value === 'all') params.delete(param);
      else params.set(param, value);
    }
    replaceQuery(params);
  }

  const transactionsQuery = useServerTransactions();
  const budgetQuery = useServerBudget();
  const accountsQuery = useServerAccounts();
  const cardsQuery = useServerCreditCards();

  const transactions = useMemo(
    () => transactionsQuery.data ?? [],
    [transactionsQuery.data],
  );

  const envelopes = useMemo(
    () => (budgetQuery.data ?? []).flatMap((set) => set.envelopes),
    [budgetQuery.data],
  );

  // Accounts and credit cards both appear in the account filter.
  const filterSources = useMemo(
    () => [...(accountsQuery.data ?? []), ...(cardsQuery.data ?? [])],
    [accountsQuery.data, cardsQuery.data],
  );

  const activeMonths = useMemo(
    () =>
      new Set(transactions.map((transaction) => transaction.date.slice(0, 7))),
    [transactions],
  );

  const filtered = useMemo(
    () =>
      transactions.filter((transaction) =>
        matchesFilters(transaction, {
          search,
          typeFilter,
          monthFilter,
          dayFilter,
          envelopeFilter,
          accountFilter,
        }),
      ),
    [
      transactions,
      search,
      typeFilter,
      monthFilter,
      dayFilter,
      envelopeFilter,
      accountFilter,
    ],
  );

  // Every filter except type, so the summary keeps all three totals.
  const filteredAnyType = useMemo(
    () =>
      transactions.filter((transaction) =>
        matchesFilters(transaction, {
          search,
          typeFilter: 'all',
          monthFilter,
          dayFilter,
          envelopeFilter,
          accountFilter,
        }),
      ),
    [
      transactions,
      search,
      monthFilter,
      dayFilter,
      envelopeFilter,
      accountFilter,
    ],
  );

  // Only rows the current filters show count as selected.
  const visibleSelected = useMemo(
    () => filtered.filter((transaction) => selectedIds.has(transaction.id)),
    [filtered, selectedIds],
  );

  function resetFilters() {
    setFilters({
      search: '',
      typeFilter: 'all',
      monthFilter: 'all',
      dayFilter: 'all',
      envelopeFilter: 'all',
      accountFilter: 'all',
    });
  }

  function handleDelete() {
    if (!deleting) return;
    const target = deleting;
    deleteTransaction.mutate(target.id, {
      onSuccess: () => {
        toast.add({
          title: 'Transaction deleted',
          description: `${transactionTitle(target)} · ${formatCurrency(target.amountMinor)}`,
        });
        setDeleting(null);
        setExpandedId(null);
        setSelectedIds((prev) => {
          const next = new Set(prev);
          next.delete(target.id);
          return next;
        });
      },
      onError: (error) => {
        toast.add({
          title: 'Could not delete the transaction',
          description: errorMessage(error),
        });
      },
    });
  }

  const bulk = useBulkActions({
    selected: visibleSelected,
    envelopes,
    onDone: () => {
      setSelectedIds(new Set());
      setExpandedId(null);
    },
  });

  const period = filterPeriod({
    search,
    typeFilter,
    monthFilter,
    dayFilter,
    envelopeFilter,
    accountFilter,
  });

  function handleExport() {
    const selected = visibleSelected;
    const header = [
      'Date',
      'Payee',
      'Type',
      `Amount (${getCurrency()})`,
      'Envelope',
      'Account',
      'Notes',
    ].join(',');

    const rows = selected.map((transaction) =>
      [
        csvCell(transaction.date.slice(0, 10)),
        csvCell(transaction.payee),
        csvCell(transaction.type),
        csvCell(fromMinor(transaction.amountMinor)),
        csvCell(
          transaction.envelope?.name ?? transaction.toEnvelope?.name ?? null,
        ),
        csvCell(
          transaction.account?.name ??
            transaction.toAccount?.name ??
            transaction.creditCard?.name ??
            null,
        ),
        csvCell(transaction.notes),
      ].join(','),
    );

    const blob = new Blob([[header, ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'transactions.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-6 pb-16">
      <PageHeader
        title="Transactions"
        description="Every income, expense, and transfer in the household."
        actions={
          <Button onClick={() => openLogTransaction()}>
            <PlusIcon className="size-4" />
            Log transaction
          </Button>
        }
      />

      {transactionsQuery.isError ? (
        <ErrorState
          message="Transactions could not be loaded."
          onRetry={() => transactionsQuery.refetch()}
        />
      ) : transactionsQuery.isPending ? (
        <TransactionsSkeleton />
      ) : transactions.length === 0 ? (
        <EmptyState
          variant="transactions"
          title="No transactions yet"
          description="Log income, expenses, and transfers to build the household ledger."
          actionLabel="Log a transaction"
          onAction={() => openLogTransaction()}
        />
      ) : (
        <>
          <TransactionSummary
            transactions={filteredAnyType}
            period={period}
            selectedType={transactionType(typeFilter)}
            onSelectType={(type) =>
              setFilters({ typeFilter: typeFilter === type ? 'all' : type })
            }
            onClearType={() => setFilters({ typeFilter: 'all' })}
          />

          <TransactionFilters
            search={search}
            setSearch={(value) => setFilters({ search: value })}
            typeFilter={typeFilter}
            setTypeFilter={(value) => setFilters({ typeFilter: value })}
            monthFilter={monthFilter}
            setMonthFilter={(value) =>
              setFilters({ monthFilter: value, dayFilter: 'all' })
            }
            activeMonths={activeMonths}
            dayFilter={dayFilter === 'all' ? null : dayFilter}
            clearDayFilter={() => setFilters({ dayFilter: 'all' })}
            envelopeFilter={envelopeFilter}
            setEnvelopeFilter={(value) => setFilters({ envelopeFilter: value })}
            envelopes={envelopes}
            accountFilter={accountFilter}
            setAccountFilter={(value) => setFilters({ accountFilter: value })}
            accounts={filterSources}
            onReset={resetFilters}
          />

          <TransactionTable
            transactions={filtered}
            selectedIds={selectedIds}
            setSelectedIds={setSelectedIds}
            expandedId={expandedId}
            setExpandedId={setExpandedId}
            onEdit={setEditing}
            onDelete={setDeleting}
            onRepeat={(transaction) =>
              openLogTransaction(repeatValues(transaction))
            }
            onFilterEnvelope={(id) => setFilters({ envelopeFilter: id })}
            onFilterAccount={(id) => setFilters({ accountFilter: id })}
          />

          <TransactionActions
            selected={visibleSelected}
            envelopes={envelopes}
            isPending={bulk.isPending}
            onMove={bulk.move}
            onDelete={() => bulk.setDeleteOpen(true)}
            onExport={handleExport}
            onClear={() => setSelectedIds(new Set())}
          />
          <ConfirmDialog
            open={bulk.deleteOpen}
            onOpenChange={bulk.setDeleteOpen}
            title={`Delete ${visibleSelected.length} ${visibleSelected.length === 1 ? 'transaction' : 'transactions'}?`}
            description="They are removed for good and account balances update. This cannot be undone."
            confirmLabel="Delete"
            isPending={bulk.isPending}
            onConfirm={bulk.remove}
          />
        </>
      )}

      <EditTransactionDialog
        transaction={editing}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title="Delete this transaction?"
        description={
          deleting
            ? `${transactionTitle(deleting)} for ${formatCurrency(deleting.amountMinor)} will be removed, and balances and the budget will update. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete transaction"
        onConfirm={handleDelete}
        isPending={deleteTransaction.isPending}
      />
    </div>
  );
}

const filterSkeletons = ['type', 'month', 'envelope', 'account'];
const rowSkeletons = [
  'row-1',
  'row-2',
  'row-3',
  'row-4',
  'row-5',
  'row-6',
  'row-7',
  'row-8',
];

/** Loading state shaped like the summary card, filter bar and ledger table. */
function TransactionsSkeleton() {
  return (
    <>
      <SummaryCardSkeleton stats={0} legend={3} />
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <Skeleton className="h-9 w-full lg:max-w-xs" />
        <div className="hidden gap-2 lg:flex">
          {filterSkeletons.map((key) => (
            <Skeleton key={key} className="h-9 w-32" />
          ))}
        </div>
      </div>
      <div className="overflow-hidden rounded-xl border" aria-hidden="true">
        <div className="flex h-10 items-center gap-4 bg-muted/40 px-3">
          <Skeleton className="size-4 rounded-sm" />
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-3 w-20" />
          <Skeleton className="ml-auto h-3 w-16" />
        </div>
        <div className="flex h-8 items-center border-t bg-muted/20 px-3">
          <Skeleton className="h-3 w-28" />
        </div>
        {rowSkeletons.map((key) => (
          <div
            key={key}
            className="flex h-[53px] items-center gap-4 border-t px-3"
          >
            <Skeleton className="size-4 rounded-sm" />
            <Skeleton className="hidden h-3.5 w-14 sm:block" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-36" />
              <Skeleton className="h-3 w-24" />
            </div>
            <div className="hidden w-40 space-y-1.5 md:block">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3 w-20" />
            </div>
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="size-4 rounded-sm" />
          </div>
        ))}
      </div>
    </>
  );
}
