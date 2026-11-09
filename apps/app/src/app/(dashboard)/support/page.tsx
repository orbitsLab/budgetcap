import type { Metadata } from 'next';
import { SupportPageClient } from '@/components/support/support-page-client';

export const metadata: Metadata = {
  title: 'Help & Support | BudgetCap',
  description:
    'Guides, FAQs, and customer support for managing your budget and accounts.',
};

export default function SupportPage() {
  return <SupportPageClient />;
}
