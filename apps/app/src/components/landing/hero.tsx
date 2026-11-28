import { Button } from '@budgetcap/ui/components/button';
import { Progress } from '@budgetcap/ui/components/progress';
import { ArrowRightIcon, MouseIcon, SparklesIcon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import Link from 'next/link';

const envelopes = [
  { name: 'Groceries', spent: 6200, budget: 8000 },
  { name: 'Dining Out', spent: 2100, budget: 3000 },
  { name: 'Transport', spent: 2300, budget: 2500 },
  { name: 'Savings', spent: 5000, budget: 10000 },
];

/** Staggered start for each envelope bar, written out whole so Tailwind generates them. */
const fillDelays = [
  '[&_[data-slot=progress-indicator]]:delay-300',
  '[&_[data-slot=progress-indicator]]:delay-400',
  '[&_[data-slot=progress-indicator]]:delay-500',
  '[&_[data-slot=progress-indicator]]:delay-600',
];

/** Whole rupees with Indian digit grouping, e.g. ₹10,000. */
function rupees(amount: number) {
  return `₹${amount.toLocaleString('en-IN')}`;
}

/** Sample month of envelopes whose bars fill once when the page loads. */
function EnvelopePreview() {
  return (
    <div
      className="w-full max-w-[380px] rounded-2xl bg-card shadow-[0_24px_48px_-24px_rgb(0_0_0/0.35)] ring-1 ring-foreground/10"
      aria-label="Sample monthly budget"
      role="img"
    >
      <div className="flex items-center justify-between border-b px-5 pt-5 pb-4">
        <div>
          <p className="text-xs text-muted-foreground">September 2026</p>
          <p className="mt-0.5 font-semibold">Monthly Budget</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Remaining</p>
          <p className="text-sm font-semibold tabular-nums text-accent-foreground">
            ₹11,900
          </p>
        </div>
      </div>

      <div className="space-y-4 px-5 py-4">
        {envelopes.map((envelope, index) => {
          const remaining = envelope.budget - envelope.spent;
          return (
            <div key={envelope.name} className="space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium">{envelope.name}</span>
                <span className="text-xs tabular-nums text-muted-foreground">
                  {rupees(envelope.spent)} / {rupees(envelope.budget)}
                </span>
              </div>
              <Progress
                value={(envelope.spent / envelope.budget) * 100}
                aria-hidden="true"
                className={cn(
                  '[&_[data-slot=progress-track]]:h-1.5',
                  '[&_[data-slot=progress-indicator]]:motion-safe:animate-in [&_[data-slot=progress-indicator]]:motion-safe:slide-in-from-left-full [&_[data-slot=progress-indicator]]:motion-safe:duration-1000 [&_[data-slot=progress-indicator]]:motion-safe:ease-out [&_[data-slot=progress-indicator]]:motion-safe:fill-mode-backwards',
                  fillDelays[index],
                )}
              />
              <p className="text-xs tabular-nums text-muted-foreground">
                {rupees(remaining)} remaining
              </p>
            </div>
          );
        })}
      </div>

      <div className="px-5 pb-5">
        <div className="flex items-center gap-2 rounded-xl bg-muted/60 p-3">
          <span
            className="size-2 shrink-0 rounded-full bg-primary"
            aria-hidden="true"
          />
          <p className="text-xs text-muted-foreground">
            ₹5,000 income received today
          </p>
        </div>
      </div>
    </div>
  );
}

/** Headline, calls to action and a sample budget; signed-in visitors get one link into the app. */
export function Hero({ appHref }: { appHref: string | null }) {
  return (
    <section className="relative flex min-h-svh flex-col justify-center overflow-hidden px-4 pt-24 pb-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -z-10 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-primary/15 blur-[120px] dark:bg-primary/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle,var(--foreground)_1px,transparent_1px)] bg-size-[28px_28px] opacity-[0.04] dark:opacity-[0.06]"
      />

      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-12 lg:flex-row lg:gap-8">
        <div className="max-w-xl flex-1 text-center lg:text-left">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-xs font-semibold text-accent-foreground ring-1 ring-primary/20">
            <SparklesIcon className="size-3.5" aria-hidden="true" />
            Zero-based budgeting · Built for India 🇮🇳
          </p>

          <h1 className="mb-6 text-5xl leading-[1.08] font-bold tracking-tight text-balance sm:text-6xl lg:text-7xl">
            Every <span className="text-accent-foreground">₹ Rupee</span>
            <br />
            Has a Purpose
          </h1>

          <p className="mb-8 text-lg leading-relaxed text-pretty text-muted-foreground">
            BudgetCap gives every rupee a job before the month begins. Set up
            envelopes, track spending, and finally feel in control of your
            household finances — completely free.
          </p>

          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
            {appHref ? (
              <Button
                size="lg"
                className="h-11 w-full px-8 sm:w-auto"
                nativeButton={false}
                render={
                  <Link href={appHref}>
                    Go to dashboard
                    <ArrowRightIcon aria-hidden="true" />
                  </Link>
                }
              />
            ) : (
              <>
                <Button
                  size="lg"
                  className="h-11 w-full px-8 sm:w-auto"
                  nativeButton={false}
                  render={
                    <Link href="/auth/signup">
                      Start budgeting free
                      <ArrowRightIcon aria-hidden="true" />
                    </Link>
                  }
                />
                <Button
                  size="lg"
                  variant="outline"
                  className="h-11 w-full px-8 sm:w-auto"
                  nativeButton={false}
                  render={<Link href="/auth/signin">Sign in</Link>}
                />
              </>
            )}
          </div>

          <p className="mt-6 text-sm text-balance text-muted-foreground">
            No credit card required · Free forever · Indian Rupees (₹)
          </p>
        </div>

        <div className="flex w-full shrink-0 justify-center lg:w-auto">
          <EnvelopePreview />
        </div>
      </div>

      <a
        href="#features"
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-xs text-muted-foreground transition-colors hover:text-foreground lg:flex"
      >
        Scroll to explore
        <MouseIcon className="size-5" aria-hidden="true" />
      </a>
    </section>
  );
}
