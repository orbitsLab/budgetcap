import type { Metadata } from 'next';
import { CreditCardDetailClient } from '@/components/credit-cards/credit-card-detail-client';

export const metadata: Metadata = {
  title: 'Credit card | BudgetCap',
  description: 'Usage, bill dates, payments and details for one credit card.',
};

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CreditCardDetailClient id={id} />;
}
