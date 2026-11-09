'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { ArrowLeftRightIcon, HistoryIcon, PlusIcon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { TransactionTable } from '@/components/transactions/transaction-table';
import { useServerAccounts } from '@/hooks/use-server-accounts';
import { useServerBudget } from '@/hooks/use-server-budget';
import { useServerTransactions } from '@/hooks/use-server-transactions';
import { isDemoMode } from '@/lib/auth-client';
import { type FullTransaction, fullTransactions } from '@/lib/seed';
import { EnvelopeBalancesSidebar } from './envelope-balances-sidebar';
import { EnvelopeTransferForm } from './envelope-transfer-form';
import { LogTransactionForm } from './log-transaction-form';

type ActiveTab = 'log' | 'envelope-transfer' | 'history';

export function TransfersPageClient() {
  const isDemo = isDemoMode();
  const [activeTab, setActiveTab] = useState<ActiveTab>('log');

  const { data: accounts } = useServerAccounts();
  const { data: budgetSets } = useServerBudget();
  const { data: serverTransactions } = useServerTransactions();

  const allEnvelopes = useMemo(() => {
    if (!budgetSets) return [];
    return budgetSets.flatMap((s) => s.envelopes);
  }, [budgetSets]);

  const availableAccounts = useMemo(() => {
    return accounts ?? [];
  }, [accounts]);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const transactionsData = useMemo<FullTransaction[]>(() => {
    if (serverTransactions && serverTransactions.length > 0) {
      return serverTransactions.map((st) => {
        const isIncome = st.type === 'INCOME';
        const val = st.amountInPaise / 100;
        return {
          id: st.id,
          merchant: st.payee || 'Transaction',
          transactionId: `TX_${st.id.slice(-6).toUpperCase()}`,
          amount: isIncome ? val : -val,
          date: new Date(st.date).toLocaleDateString('en-IN', {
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

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Transactions & Transfers
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Log household spending, record income, and rebalance budget
            envelopes.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl border bg-muted/40 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('log')}
            className={cn(
              'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
              activeTab === 'log'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <PlusIcon className="size-3.5" />
            Log Transaction
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('envelope-transfer')}
            className={cn(
              'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
              activeTab === 'envelope-transfer'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <ArrowLeftRightIcon className="size-3.5" />
            Envelope Transfer
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={cn(
              'flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer',
              activeTab === 'history'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <HistoryIcon className="size-3.5" />
            Ledger ({transactionsData.length})
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'log' && (
          <motion.div
            key="tab-log"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            <LogTransactionForm
              accounts={availableAccounts}
              envelopes={allEnvelopes}
            />
            <EnvelopeBalancesSidebar envelopes={allEnvelopes} />
          </motion.div>
        )}

        {activeTab === 'envelope-transfer' && (
          <motion.div
            key="tab-transfer"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="max-w-2xl mx-auto w-full"
          >
            <EnvelopeTransferForm envelopes={allEnvelopes} />
          </motion.div>
        )}

        {activeTab === 'history' && (
          <motion.div
            key="tab-history"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Transaction Ledger</CardTitle>
                <CardDescription>
                  Full audit trail of all recorded household expenses, incomes,
                  and reallocations.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {transactionsData.length === 0 ? (
                  <EmptyState
                    variant="transactions"
                    title="No transactions logged yet"
                    description="Use the Log Transaction tab to record your first expense or income."
                    actionLabel="Log Transaction"
                    onAction={() => setActiveTab('log')}
                  />
                ) : (
                  <TransactionTable
                    transactions={transactionsData}
                    selectedIds={selectedIds}
                    setSelectedIds={setSelectedIds}
                    expandedId={expandedId}
                    setExpandedId={setExpandedId}
                  />
                )}
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
