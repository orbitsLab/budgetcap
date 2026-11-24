import type { Metadata } from 'next';
import { CreditCardsPageClient } from '@/components/credit-cards/credit-cards-page-client';

export const metadata: Metadata = {
  title: 'Credit cards | BudgetCap',
  description: 'Credit card limits, usage, bill dates and payments.',
};

export default function Page() {
  return <CreditCardsPageClient />;
}
