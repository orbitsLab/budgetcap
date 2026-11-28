import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AnalyticsPageClient } from '@/components/analytics/analytics-page-client';

export const metadata: Metadata = {
  title: 'Analytics | BudgetCap',
  description:
    'Spending by envelope, month-over-month change, and recurring charges.',
};

export default function AnalyticsPage() {
  return (
    <Suspense>
      <AnalyticsPageClient />
    </Suspense>
  );
}
