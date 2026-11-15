import type { Metadata } from 'next';
import { BudgetPageClient } from '@/components/budget/budget-page-client';

export const metadata: Metadata = {
  title: 'Budget | BudgetCap',
  description: 'Allocate income into envelopes and track what is left.',
};

export default function BudgetPage() {
  return <BudgetPageClient />;
}
