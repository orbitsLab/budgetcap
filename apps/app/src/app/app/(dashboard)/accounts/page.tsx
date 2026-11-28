import type { Metadata } from 'next';
import { AccountsPageClient } from '@/components/accounts/accounts-page-client';

export const metadata: Metadata = {
  title: 'Accounts | BudgetCap',
  description: 'Household checking, savings, and cash balances.',
};

export default function Page() {
  return <AccountsPageClient />;
}
