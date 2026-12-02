import { FloatingFeatureCards } from '@/components/floating-feature-cards';
import { BackgroundCubesGrid } from '@/components/ui/background-cubes-grid';
import { CanvasText } from '@/components/ui/canvas-text';
import { CloudShader } from '@/components/ui/cloud-shader';
import { WaitlistForm } from '@/components/waitlist-form';
import { WaitlistNav } from '@/components/waitlist-nav';
import { WisprFlowBudget } from '@/components/wispr-flow-budget';

const MONEY_COLORS = [
  'rgba(49, 204, 143, 1)',
  'rgba(16, 185, 129, 0.92)',
  'rgba(5, 141, 87, 0.88)',
  'rgba(110, 231, 183, 0.85)',
  'rgba(4, 120, 74, 0.95)',
];

export default function Home() {
  return (
    <div className="relative isolate flex min-h-dvh w-full flex-col overflow-hidden">
      {/* Split-horizon ambient background: CloudShader top half, BackgroundCubesGrid bottom half */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 flex flex-col"
      >
        <div className="relative h-1/2 w-full overflow-hidden">
          <CloudShader
            className="h-full min-h-0 w-full"
            skyTopColor="#6aa8dc"
            skyBottomColor="#edf4f1"
            cloudColor="#fbf8f2"
            count={6}
            speed={0.85}
          />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-[#fafaf9]" />
        </div>

        <div className="relative h-1/2 w-full overflow-hidden bg-[#fafaf9]">
          <BackgroundCubesGrid
            className="h-full w-full"
            topColor="#fafaf9"
            leftColor="#e7e5e4"
            rightColor="#d6d3d1"
            glowColor="#31cc8f"
            glow={0.55}
            cellSize={140}
          />
          <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#fafaf9] to-transparent" />
        </div>
      </div>

      {/* Top Navigation */}
      <WaitlistNav />

      {/* Floating Glass Feature Cards */}
      <FloatingFeatureCards />

      {/* Centered Hero (lifted above bottom cashflow textline; pointer-events-none lets side cards receive hover) */}
      <main className="pointer-events-none relative z-20 mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-5 pt-6 pb-24 sm:px-8 sm:pb-28 lg:pb-32">
        <section className="pointer-events-auto mx-auto max-w-xl text-center">
          <h1 className="mx-auto max-w-[18ch] text-[clamp(2rem,4.2vw,3.35rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-[#111827] text-balance">
            Stop wondering where your{' '}
            <CanvasText
              text="money"
              backgroundClassName="bg-[#04784a]"
              colors={MONEY_COLORS}
              lineGap={4}
              animationDuration={14}
            />{' '}
            went. Tell it where to go.
          </h1>

          <p className="mx-auto mt-5 max-w-[44ch] text-[clamp(1rem,1.4vw,1.125rem)] leading-[1.6] text-[#4b5563] text-pretty">
            Envelope budgeting paired with virtual cards, instant transfers, and
            multi-currency tracking for households.
          </p>

          <div className="mt-8 flex justify-center">
            <WaitlistForm />
          </div>
        </section>
      </main>

      {/* Full-width sweeping cashflow textline */}
      <WisprFlowBudget />
    </div>
  );
}
