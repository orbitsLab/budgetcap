import { CTA } from '@/components/landing/cta';
import { Features } from '@/components/landing/features';
import { Footer } from '@/components/landing/footer';
import { Hero } from '@/components/landing/hero';
import { LandingNav } from '@/components/landing/nav';
import { Pricing } from '@/components/landing/pricing';
import { StatsBar } from '@/components/landing/stats-bar';

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground antialiased selection:bg-primary selection:text-primary-foreground">
      <LandingNav />
      <main className="flex-1">
        <Hero />
        <StatsBar />
        <Features />
        <Pricing />
        <CTA />
      </main>
      <Footer />
    </div>
  );
}
