'use client';

import { useMemo, useState } from 'react';
import { TransactionActions } from '@/components/transactions/transaction-actions';
import { TransactionFilters } from '@/components/transactions/transaction-filters';
import { TransactionSummary } from '@/components/transactions/transaction-summary';
import { TransactionTable } from '@/components/transactions/transaction-table';
import { useServerTransactions } from '@/hooks/use-server-transactions';
import { isDemoMode } from '@/lib/auth-client';
import { type FullTransaction, fullTransactions } from '@/lib/seed';

export function TransactionsPageClient() {
  const isDemo = isDemoMode();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: serverTransactions } = useServerTransactions();

  const sourceData = useMemo<FullTransaction[]>(() => {
    if (serverTransactions && serverTransactions.length > 0) {
      return serverTransactions.map((st) => {
        const isIncome = st.type === 'INCOME';
        const val = st.amountInPaise / 100;
        return {
          id: st.id,
          merchant: st.payee || 'Transaction',
          transactionId: `TX_${st.id.slice(-6).toUpperCase()}`,
          amount: isIncome ? val : -val,
          date: new Date(st.date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
          logo: '/logos/cash-app-com.png',
          category: st.type === 'TRANSFER' ? 'Transfer' : 'General',
          status: 'completed',
          type: isIncome ? 'income' : 'expense',
          notes: st.notes ?? undefined,
        };
      });
    }
    return isDemo ? fullTransactions : [];
  }, [serverTransactions, isDemo]);

  const categories = useMemo(() => {
    const cats = new Set(sourceData.map((t) => t.category));
    return Array.from(cats).sort();
  }, [sourceData]);

  const filteredData = useMemo(() => {
    let data: FullTransaction[] = sourceData;

    if (search) {
      const q = search.toLowerCase();
      data = data.filter(
        (t) =>
          t.merchant.toLowerCase().includes(q) ||
          t.transactionId.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q),
      );
    }

    if (categoryFilter !== 'all') {
      data = data.filter((t) => t.category === categoryFilter);
    }

    if (statusFilter !== 'all') {
      data = data.filter((t) => t.status === statusFilter);
    }

    if (typeFilter !== 'all') {
      data = data.filter((t) => t.type === typeFilter);
    }

    return data;
  }, [search, categoryFilter, statusFilter, typeFilter, sourceData]);

  function handleExport() {
    const selected = fullTransactions.filter((t) => selectedIds.has(t.id));
    const header = 'Merchant,Transaction ID,Amount,Date,Status,Type';
    const rows = selected.map(
      (t) =>
        `"${t.merchant}","${t.transactionId}",${t.amount},"${t.date}","${t.status}","${t.type}"`,
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'transactions.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-4">
      <TransactionSummary transactions={filteredData} />

      <TransactionFilters
        search={search}
        setSearch={setSearch}
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        typeFilter={typeFilter}
        setTypeFilter={setTypeFilter}
        categories={categories}
      />

      <TransactionTable
        transactions={filteredData}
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
    </div>
  );
}
