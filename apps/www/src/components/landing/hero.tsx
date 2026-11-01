import { Button } from '@budgetcap/ui/components/button';
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  SparklesIcon,
} from '@budgetcap/ui/icons';

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-16 pb-20 md:pt-24 md:pb-32">
      {/* Background radial gradient glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/10 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="container max-w-6xl px-4 sm:px-8 text-center mx-auto">
        {/* Modern Pill Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-1.5 text-xs font-medium text-primary mb-8 shadow-sm">
          <SparklesIcon className="size-3.5" />
          <span>Next-Generation Fintech + Envelope Budgeting</span>
        </div>

        {/* Main Value Proposition */}
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-foreground max-w-4xl mx-auto leading-[1.1]">
          Stop wondering where your money went.{' '}
          <span className="bg-gradient-to-r from-primary to-emerald-500 bg-clip-text text-transparent">
            Tell it where to go.
          </span>
        </h1>

        <p className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          Combine time-tested envelope budgeting with cutting-edge fintech
          tools: virtual cards, instant transfers, smart spending heatmaps, and
          multi-currency tracking.
        </p>

        {/* Call to Actions */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button
            size="lg"
            className="h-12 px-8 text-base shadow-lg shadow-primary/20 gap-2"
            render={
              <a
                href="http://localhost:3000/register"
                className="flex items-center gap-2"
              >
                Start Free Today <ArrowRightIcon className="size-4" />
              </a>
            }
          />
          <Button
            size="lg"
            variant="outline"
            className="h-12 px-8 text-base"
            render={
              <a href="http://localhost:3000/dashboard">Explore Live Demo</a>
            }
          />
        </div>

        {/* Micro guarantees */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <CheckCircle2Icon className="size-4 text-emerald-500" /> No credit
            card required
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2Icon className="size-4 text-emerald-500" />{' '}
            Multi-household sync
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2Icon className="size-4 text-emerald-500" />{' '}
            Multi-currency (INR, USD, EUR, GBP)
          </span>
        </div>
      </div>
    </section>
  );
}
