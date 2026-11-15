import type { Metadata } from 'next';
import { TransfersPageClient } from '@/components/transfers/transfers-page-client';

export const metadata: Metadata = {
  title: 'Transfers | BudgetCap',
  description: 'Log transactions and move money between envelopes.',
};

export default function TransfersPage() {
  return <TransfersPageClient />;
}
