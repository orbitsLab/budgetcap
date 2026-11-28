import type { Metadata } from 'next';
import { EnvelopePageClient } from '@/components/envelopes/envelope-page-client';

export const metadata: Metadata = {
  title: 'Envelopes | BudgetCap',
  description: 'Manage envelope sets and the categories inside them.',
};

export default function Page() {
  return <EnvelopePageClient />;
}
