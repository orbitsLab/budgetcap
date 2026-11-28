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

      {/* Left-aligned Hero + Optional Wispr Flow Curve on Right */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-center px-5 py-10 sm:px-8">
        <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <section className="rounded-[28px] border border-black/[0.07] bg-white/82 p-7 text-left shadow-[0_24px_64px_-16px_rgba(15,23,42,0.12)] backdrop-blur-md sm:p-10 lg:col-span-7">
            <h1 className="max-w-[18ch] text-[clamp(2rem,4.2vw,3.35rem)] font-semibold leading-[1.08] tracking-[-0.035em] text-[#111827] text-balance">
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

            <p className="mt-5 max-w-[46ch] text-[clamp(1rem,1.4vw,1.125rem)] leading-[1.6] text-[#374151] text-pretty">
              Envelope budgeting paired with virtual cards, instant transfers,
              and multi-currency tracking for households.
            </p>

            <div className="mt-8">
              <WaitlistForm />
            </div>

            <p className="mt-4 text-xs text-[#4b5563]">
              Early access for households · INR, USD, EUR, GBP
            </p>
          </section>

          <div className="hidden lg:col-span-5 lg:block">
            <WisprFlowBudget />
          </div>
        </div>
      </main>
    </div>
  );
}
