import type { Metadata } from 'next';
import { NotificationsPageClient } from '@/components/notifications/notifications-page-client';

export const metadata: Metadata = {
  title: 'Notifications | BudgetCap',
  description:
    'Transaction alerts, budget warning notifications, and system updates.',
};

export default function NotificationsPage() {
  return <NotificationsPageClient />;
}
