import type { Metadata } from 'next';
import { AccountDetailClient } from '@/components/accounts/account-detail-client';

export const metadata: Metadata = {
  title: 'Account | BudgetCap',
  description: 'Balance history, activity and details for one account.',
};

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AccountDetailClient id={id} />;
}
