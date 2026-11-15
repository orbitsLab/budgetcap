'use client';

import { Button } from '@budgetcap/ui/components/button';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { PlusIcon } from '@budgetcap/ui/icons';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { TransactionActions } from '@/components/transactions/transaction-actions';
import { TransactionFilters } from '@/components/transactions/transaction-filters';
import { TransactionSummary } from '@/components/transactions/transaction-summary';
import { TransactionTable } from '@/components/transactions/transaction-table';
import { useServerAccounts } from '@/hooks/use-server-accounts';
import { useServerBudget } from '@/hooks/use-server-budget';
import {
  type ServerTransaction,
  useServerTransactions,
} from '@/hooks/use-server-transactions';

type Filters = {
  search: string;
  typeFilter: string;
  monthFilter: string;
  envelopeFilter: string;
  accountFilter: string;
};

function csvCell(value: string | number | null): string {
  const text = value === null ? '' : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

function matchesSearch(
  transaction: ServerTransaction,
  rawQuery: string,
): boolean {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return true;

  return [
    transaction.payee,
    transaction.notes,
    transaction.envelope?.name,
    transaction.toEnvelope?.name,
    transaction.account?.name,
    transaction.toAccount?.name,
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
    filters.envelopeFilter !== 'all' &&
    transaction.envelopeId !== filters.envelopeFilter &&
    transaction.toEnvelopeId !== filters.envelopeFilter
  ) {
    return false;
  }
  if (
    filters.accountFilter !== 'all' &&
    transaction.accountId !== filters.accountFilter &&
    transaction.toAccountId !== filters.accountFilter
  ) {
    return false;
  }

  return matchesSearch(transaction, filters.search);
}

export function TransactionsPageClient() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [envelopeFilter, setEnvelopeFilter] = useState('all');
  const [accountFilter, setAccountFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const transactionsQuery = useServerTransactions({ limit: 200 });
  const budgetQuery = useServerBudget();
  const accountsQuery = useServerAccounts();

  const transactions = useMemo(
    () => transactionsQuery.data ?? [],
    [transactionsQuery.data],
  );

  const envelopes = useMemo(
    () => (budgetQuery.data ?? []).flatMap((set) => set.envelopes),
    [budgetQuery.data],
  );

  const accounts = useMemo(
    () => accountsQuery.data ?? [],
    [accountsQuery.data],
  );

  const months = useMemo(() => {
    const keys = new Set(
      transactions.map((transaction) => transaction.date.slice(0, 7)),
    );
    return Array.from(keys)
      .sort()
      .reverse()
      .map((key) => ({
        value: key,
        label: new Date(`${key}-01T00:00:00`).toLocaleDateString('en-IN', {
          month: 'long',
          year: 'numeric',
        }),
      }));
  }, [transactions]);

  const filtered = useMemo(
    () =>
      transactions.filter((transaction) =>
        matchesFilters(transaction, {
          search,
          typeFilter,
          monthFilter,
          envelopeFilter,
          accountFilter,
        }),
      ),
    [
      transactions,
      search,
      typeFilter,
      monthFilter,
      envelopeFilter,
      accountFilter,
    ],
  );

  function resetFilters() {
    setSearch('');
    setTypeFilter('all');
    setMonthFilter('all');
    setEnvelopeFilter('all');
    setAccountFilter('all');
  }

  function handleExport() {
    const selected = transactions.filter((transaction) =>
      selectedIds.has(transaction.id),
    );
    const header = [
      'Date',
      'Payee',
      'Type',
      'Amount (INR)',
      'Envelope',
      'Account',
      'Notes',
    ].join(',');

    const rows = selected.map((transaction) =>
      [
        csvCell(transaction.date.slice(0, 10)),
        csvCell(transaction.payee),
        csvCell(transaction.type),
        csvCell((transaction.amountInPaise / 100).toFixed(2)),
        csvCell(
          transaction.envelope?.name ?? transaction.toEnvelope?.name ?? null,
        ),
        csvCell(
          transaction.account?.name ?? transaction.toAccount?.name ?? null,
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
          <Button nativeButton={false} render={<Link href="/transfers" />}>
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
        <Skeleton className="h-64 w-full rounded-xl" />
      ) : transactions.length === 0 ? (
        <EmptyState
          variant="transactions"
          title="No transactions yet"
          description="Log income, expenses, and transfers to build the household ledger."
          actionLabel="Log a transaction"
          onAction={() => router.push('/transfers')}
        />
      ) : (
        <>
          <TransactionSummary transactions={filtered} />

          <TransactionFilters
            search={search}
            setSearch={setSearch}
            typeFilter={typeFilter}
            setTypeFilter={setTypeFilter}
            monthFilter={monthFilter}
            setMonthFilter={setMonthFilter}
            months={months}
            envelopeFilter={envelopeFilter}
            setEnvelopeFilter={setEnvelopeFilter}
            envelopes={envelopes}
            accountFilter={accountFilter}
            setAccountFilter={setAccountFilter}
            accounts={accounts}
            onReset={resetFilters}
          />

          <TransactionTable
            transactions={filtered}
            selectedIds={selectedIds}
            setSelectedIds={setSelectedIds}
            expandedId={expandedId}
            setExpandedId={setExpandedId}
          />

          <TransactionActions
            selectedCount={selectedIds.size}
            onExport={handleExport}
            onClear={() => setSelectedIds(new Set())}
          />
        </>
      )}
    </div>
  );
}
