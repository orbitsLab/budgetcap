import type { Metadata } from 'next';
import { DashboardClient } from '@/components/dashboard/dashboard-client';

export const metadata: Metadata = {
  title: 'Overview | BudgetCap',
  description: 'Household income, allocations, accounts, and recent activity.',
};

export default function Page() {
  return <DashboardClient />;
}
