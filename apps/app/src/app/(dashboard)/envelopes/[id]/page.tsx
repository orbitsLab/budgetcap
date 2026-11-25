import type { Metadata } from 'next';
import { EnvelopeDetailClient } from '@/components/envelopes/envelope-detail-client';

export const metadata: Metadata = {
  title: 'Envelope | BudgetCap',
  description: 'Spending, budget and details for one envelope.',
};

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EnvelopeDetailClient id={id} section="envelopes" />;
}
