import { Button } from '@budgetcap/ui/components/button';
import { CheckIcon } from '@budgetcap/ui/icons';
import Link from 'next/link';

const perks = [
  'Unlimited envelopes & accounts',
  'Full transaction history',
  'Monthly budget reports',
  'Google & email sign-in',
  'Household budgeting',
  'Mobile-friendly web app',
];

/** The single free plan; signed-in visitors get a link into the app. */
export function Pricing({ appHref }: { appHref: string | null }) {
  return (
    <section id="pricing" className="scroll-mt-16 px-4 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-16 text-center">
          <p className="mb-3 text-sm font-semibold tracking-widest text-accent-foreground uppercase">
            Pricing
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-5xl">
            Completely free. No catches.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-pretty text-muted-foreground">
            BudgetCap is free forever. We believe financial tools should be
            accessible to every Indian household, regardless of income.
          </p>
        </div>

        <div className="mx-auto w-full max-w-md rounded-3xl bg-card p-8 shadow-[0_24px_48px_-28px_rgb(0_0_0/0.35)] ring-2 ring-primary/40">
          <p className="mb-6 inline-flex items-center rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
            Free Forever
          </p>

          <p className="mb-2 flex items-end gap-2">
            <span className="text-6xl font-extrabold tracking-tight tabular-nums">
              ₹0
            </span>
            <span className="mb-2 text-lg text-muted-foreground">/ month</span>
          </p>
          <p className="mb-8 text-sm text-muted-foreground">
            Everything included. No limits. No premium tier.
          </p>

          <ul className="mb-8 space-y-3">
            {perks.map((perk) => (
              <li key={perk} className="flex items-center gap-3 text-sm">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-accent-foreground">
                  <CheckIcon
                    className="size-3"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                </span>
                {perk}
              </li>
            ))}
          </ul>

          <Button
            size="lg"
            className="h-11 w-full"
            nativeButton={false}
            render={
              <Link href={appHref ?? '/auth/signup'}>
                {appHref ? 'Go to dashboard' : 'Get started — it’s free'}
              </Link>
            }
          />
        </div>
      </div>
    </section>
  );
}
