import type { Metadata } from 'next';
import { CardsPageClient } from '@/components/cards/cards-page-client';

export const metadata: Metadata = {
  title: 'Cards | BudgetCap',
  description:
    'Manage virtual and physical debit cards, limits, and security settings.',
};

export default function CardsPage() {
  return <CardsPageClient />;
}
