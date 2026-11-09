import type { Metadata } from 'next';
import { TransfersPageClient } from '@/components/transfers/transfers-page-client';

export const metadata: Metadata = {
  title: 'Transfers | BudgetCap',
  description:
    'Instant money transfers, quick pay contacts, and transfer history.',
};

export default function TransfersPage() {
  return <TransfersPageClient />;
}
