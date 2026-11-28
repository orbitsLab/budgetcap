import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TransactionsPageClient } from '@/components/transactions/transactions-page-client';

export const metadata: Metadata = {
  title: 'Transactions | BudgetCap',
  description: 'Every income, expense, and transfer in the household.',
};

export default function Page() {
  return (
    <Suspense>
      <TransactionsPageClient />
    </Suspense>
  );
}
