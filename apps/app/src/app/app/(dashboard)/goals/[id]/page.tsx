import type { Metadata } from 'next';
import { EnvelopeDetailClient } from '@/components/envelopes/envelope-detail-client';

export const metadata: Metadata = {
  title: 'Goal | BudgetCap',
  description: 'Progress, spending and details for one savings goal.',
};

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <EnvelopeDetailClient id={id} section="goals" />;
}
