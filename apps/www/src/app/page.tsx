import { Button } from '@budgetcap/ui/components/button';
import { ThemeToggle } from '@budgetcap/ui/components/theme-toggle';
import {
  ArrowRight,
  Check,
  Landmark,
  LineChart,
  LockKeyhole,
  Sparkles,
  Target,
  WalletCards,
} from '@budgetcap/ui/icons';
import Image from 'next/image';

const features = [
  [
    WalletCards,
    'Every account, one view',
    'See cash, cards, and savings together without losing the details.',
  ],
  [
    Target,
    'Budgets that stay useful',
    'Plan around real priorities and adjust without rebuilding everything.',
  ],
  [
    LineChart,
    'Progress you can read',
    'Simple trends show where your money went and what comes next.',
  ],
] as const;

export default function Home() {
  return (
    <main className="min-h-svh overflow-hidden bg-background text-foreground">
      <header className="relative z-20 border-b border-border/70 bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 lg:px-8">
          <a href="#top" className="flex items-center gap-2.5 font-semibold">
            <Image
              src="/budgetcap-logo.svg"
              alt=""
              width="30"
              height="30"
              className="h-8 w-auto object-contain"
            />
            <span className="text-lg tracking-tight">BudgetCap</span>
          </a>
          <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
            <a
              className="transition-colors hover:text-foreground"
              href="#features"
            >
              Features
            </a>
            <a
              className="transition-colors hover:text-foreground"
              href="#security"
            >
              Security
            </a>
            <a
              className="transition-colors hover:text-foreground"
              href="#pricing"
            >
              Pricing
            </a>
          </nav>
          <div className="hidden items-center gap-2 sm:flex">
            <ThemeToggle />
            <Button variant="ghost" asChild>
              <a href="http://localhost:3001">Sign in</a>
            </Button>
            <Button asChild>
              <a href="http://localhost:3001">
                Start free <ArrowRight aria-hidden="true" />
              </a>
            </Button>
          </div>
          <div className="flex items-center gap-2 sm:hidden">
            <ThemeToggle />
            <Button size="sm" asChild>
              <a href="http://localhost:3001">Open app</a>
            </Button>
          </div>
        </div>
      </header>

      <section id="top" className="relative">
        <div className="absolute inset-x-0 top-0 -z-0 h-[40rem] bg-[radial-gradient(circle_at_50%_0%,color-mix(in_oklch,var(--primary)_24%,transparent),transparent_58%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-14 px-5 py-20 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:px-8 lg:py-28">
          <div className="max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary-foreground">
              <Sparkles className="size-4 text-primary" aria-hidden="true" /> A
              calmer way to manage money
            </div>
            <h1 className="text-balance text-5xl font-semibold leading-[1.04] tracking-[-0.045em] sm:text-6xl lg:text-7xl">
              Make room for what matters.
            </h1>
            <p className="mt-7 max-w-xl text-pretty text-lg leading-8 text-muted-foreground sm:text-xl">
              BudgetCap turns scattered accounts and everyday spending into one
              clear plan you can actually keep.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" className="h-12 px-6 text-base" asChild>
                <a href="http://localhost:3001">
                  Build your budget <ArrowRight aria-hidden="true" />
                </a>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 px-6 text-base"
                asChild
              >
                <a href="#features">See how it works</a>
              </Button>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              {['Free to start', 'No card required', 'Cancel anytime'].map(
                (item) => (
                  <span key={item} className="flex items-center gap-2">
                    <Check className="size-4 text-primary" aria-hidden="true" />
                    {item}
                  </span>
                ),
              )}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl lg:mx-0">
            <div className="absolute -inset-10 -z-10 rounded-full bg-primary/15 blur-3xl" />
            <div className="rounded-[1.75rem] border border-border bg-card p-3 shadow-2xl">
              <div className="rounded-[1.35rem] border border-border bg-background p-5 sm:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Available this month
                    </p>
                    <p className="mt-1 text-4xl font-semibold tracking-tight">
                      $3,170
                    </p>
                  </div>
                  <span className="rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary-foreground">
                    On track
                  </span>
                </div>
                <div className="mt-7 grid gap-3 sm:grid-cols-3">
                  {[
                    ['Monthly income', '$8,450'],
                    ['Planned spending', '$5,280'],
                    ['Left to assign', '$3,170'],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl bg-muted/65 p-4">
                      <p className="text-xs text-muted-foreground">{label}</p>
                      <p className="mt-2 text-lg font-semibold">{value}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-7">
                  <div className="mb-3 flex items-center justify-between text-sm">
                    <span className="font-medium">Monthly plan</span>
                    <span className="text-muted-foreground">62% assigned</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full w-[62%] rounded-full bg-primary" />
                  </div>
                </div>
                <div className="mt-7 space-y-4 border-t border-border pt-5">
                  {[
                    ['Home & utilities', '$1,840', '73%'],
                    ['Everyday spending', '$960', '48%'],
                    ['Future goals', '$1,200', '80%'],
                  ].map(([label, value, progress]) => (
                    <div
                      key={label}
                      className="grid grid-cols-[1fr_auto] items-center gap-4"
                    >
                      <div>
                        <div className="flex justify-between text-sm">
                          <span>{label}</span>
                          <span className="text-muted-foreground">
                            {progress}
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: progress }}
                          />
                        </div>
                      </div>
                      <span className="text-sm font-semibold">{value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-y border-border bg-muted/35">
        <div className="mx-auto max-w-7xl px-5 py-20 lg:px-8 lg:py-24">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary-foreground">
            Money, made visible
          </p>
          <h2 className="mt-4 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">
            Less spreadsheet. More clarity.
          </h2>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            {features.map(([Icon, title, description]) => (
              <article
                key={title}
                className="rounded-2xl border border-border bg-card p-6 shadow-xs"
              >
                <div className="grid size-11 place-items-center rounded-xl bg-primary/15 text-primary-foreground">
                  <Icon className="size-5" aria-hidden="true" />
                </div>
                <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                <p className="mt-2 leading-7 text-muted-foreground">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        id="security"
        className="mx-auto grid max-w-7xl gap-10 px-5 py-20 lg:grid-cols-2 lg:items-center lg:px-8 lg:py-24"
      >
        <div>
          <div className="grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary-foreground">
            <LockKeyhole className="size-6" aria-hidden="true" />
          </div>
          <h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl">
            Your plan stays yours.
          </h2>
          <p className="mt-4 max-w-xl text-lg leading-8 text-muted-foreground">
            Thoughtful permissions, encrypted connections, and privacy-first
            defaults keep your household finances private.
          </p>
        </div>
        <div
          id="pricing"
          className="rounded-3xl border border-border bg-card p-7 shadow-lg sm:p-9"
        >
          <div className="flex items-center gap-3">
            <Landmark className="size-5 text-primary" aria-hidden="true" />
            <span className="font-semibold">BudgetCap Personal</span>
          </div>
          <div className="mt-6 flex items-end gap-2">
            <span className="text-5xl font-semibold tracking-tight">$0</span>
            <span className="pb-1 text-muted-foreground">to get started</span>
          </div>
          <Button className="mt-7 w-full" size="lg" asChild>
            <a href="http://localhost:3001">Create your account</a>
          </Button>
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <span>© 2026 BudgetCap. Plan with confidence.</span>
          <div className="flex gap-6">
            <a href="#top" className="hover:text-foreground">
              Privacy
            </a>
            <a href="#top" className="hover:text-foreground">
              Terms
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}
