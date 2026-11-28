import type { Metadata } from 'next';
import { GoalsPageClient } from '@/components/goals/goals-page-client';

export const metadata: Metadata = {
  title: 'Goals | BudgetCap',
  description: 'Track savings goals built from envelope allocations.',
};

export default function GoalsPage() {
  return <GoalsPageClient />;
}
