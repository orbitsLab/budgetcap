import type { Metadata } from 'next';
import SettingsPageClient from '@/components/settings/settings-page-client';

export const metadata: Metadata = {
  title: 'Settings | BudgetCap',
  description: 'Your profile and sign-in credentials.',
};

export default function SettingsPage() {
  return <SettingsPageClient />;
}
