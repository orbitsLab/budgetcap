import type { Metadata } from 'next';
import { CTA } from '@/components/landing/cta';
import { Features } from '@/components/landing/features';
import { Footer } from '@/components/landing/footer';
import { Hero } from '@/components/landing/hero';
import { HowItWorks } from '@/components/landing/how-it-works';
import { LandingNav } from '@/components/landing/nav';
import { Pricing } from '@/components/landing/pricing';
import { StatsBar } from '@/components/landing/stats-bar';
import { auth } from '@/lib/auth';

export const metadata: Metadata = {
  title: 'BudgetCap — Free Envelope Budgeting App for India',
  description:
    'BudgetCap is a free zero-based envelope budgeting app built for India. Track spending, plan with envelopes, and stay in control of your money — in Indian Rupees.',
};

/** Landing page; signed-in visitors get links into the app in place of sign-up. */
export default async function Home() {
  const session = await auth();
  // Where a signed-in visitor goes: setup until they have a household.
  const appHref = session?.user?.id
    ? session.householdId
      ? '/app/dashboard'
      : '/app/onboarding'
    : null;

  return (
    <div className="min-h-screen overflow-x-clip bg-background">
      <LandingNav appHref={appHref} />
      <main>
        <Hero appHref={appHref} />
        <StatsBar />
        <Features />
        <HowItWorks />
        <Pricing appHref={appHref} />
        <CTA appHref={appHref} />
      </main>
      <Footer appHref={appHref} />
    </div>
  );
}
