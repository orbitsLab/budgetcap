import type { Metadata } from 'next';
import Image from 'next/image';
import { OnboardingWizard } from '@/components/onboarding/onboarding-wizard';
import { SessionSync } from '@/components/providers/session-sync';

export const metadata: Metadata = {
  title: 'Set up your household | BudgetCap',
  description: 'Create the household, first account, and initial envelopes.',
};

export default function OnboardingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SessionSync />
      <header className="flex items-center gap-2.5 border-b px-6 py-3">
        <Image
          src="/budgetcap-logo.svg"
          alt=""
          width={28}
          height={28}
          className="size-7 object-contain"
        />
        <span className="font-semibold tracking-tight">BudgetCap</span>
      </header>

      <main className="flex flex-1 items-center justify-center py-8">
        <OnboardingWizard />
      </main>
    </div>
  );
}
