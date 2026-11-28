import type { Metadata } from 'next';
import { Suspense } from 'react';
import { TransfersPageClient } from '@/components/transfers/transfers-page-client';

export const metadata: Metadata = {
  title: 'Transfers | BudgetCap',
  description:
    'Log transactions and move money between envelopes and accounts.',
};

export default function TransfersPage() {
  // The client reads the open tab from the URL, which needs a Suspense boundary.
  return (
    <Suspense>
      <TransfersPageClient />
    </Suspense>
  );
}
