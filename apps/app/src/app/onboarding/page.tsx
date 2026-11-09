import type { Metadata } from 'next';
import Image from 'next/image';
import { OnboardingWizard } from '@/components/onboarding/onboarding-wizard';
import { SessionSync } from '@/components/providers/session-sync';

export const metadata: Metadata = {
  title: 'Welcome to BudgetCap | Quick Setup',
  description: 'Set up your household, first bank account, and envelopes.',
};

export default function OnboardingPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col justify-between">
      <SessionSync />
      {/* Top bar */}
      <header className="border-b bg-card/50 backdrop-blur-sm px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Image
            src="/budgetcap-logo.svg"
            alt="BudgetCap Logo"
            width={32}
            height={32}
            className="size-8 object-contain"
          />
          <div>
            <span className="font-bold text-base tracking-tight block">
              BudgetCap
            </span>
            <span className="text-[11px] text-muted-foreground block -mt-0.5">
              Zero-Based Budget Setup
            </span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 flex items-center justify-center py-6">
        <OnboardingWizard />
      </main>

      {/* Footer */}
      <footer className="border-t py-4 text-center text-xs text-muted-foreground">
        BudgetCap &copy; {new Date().getFullYear()} &bull; Envelope Budgeting
        System
      </footer>
    </div>
  );
}
