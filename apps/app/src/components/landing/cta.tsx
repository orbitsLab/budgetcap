import { Button } from '@budgetcap/ui/components/button';
import { ArrowRightIcon } from '@budgetcap/ui/icons';
import Link from 'next/link';

/** Closing call to action: sign up or sign in, or open the app when signed in. */
export function CTA({ appHref }: { appHref: string | null }) {
  return (
    <section className="px-4 py-24">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-primary p-10 text-center text-primary-foreground sm:p-16">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(circle,currentColor_1px,transparent_1px)] bg-size-[24px_24px] opacity-10"
        />

        <div className="relative">
          <p className="mb-4 text-sm font-semibold tracking-widest text-primary-foreground/70 uppercase">
            Ready to take control?
          </p>
          <h2 className="mb-6 text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-5xl">
            Start your zero-based
            <br className="hidden sm:block" /> budget today — free
          </h2>
          <p className="mx-auto mb-10 max-w-xl text-lg text-pretty text-primary-foreground/80">
            Join thousands of Indian households already budgeting smarter with
            BudgetCap. No credit card. No limits. Forever free.
          </p>

          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            {appHref ? (
              <Button
                size="lg"
                className="h-11 bg-background px-8 text-foreground hover:bg-background/90"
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
                  className="h-11 bg-background px-8 text-foreground hover:bg-background/90"
                  nativeButton={false}
                  render={
                    <Link href="/auth/signup">
                      Create free account
                      <ArrowRightIcon aria-hidden="true" />
                    </Link>
                  }
                />
                <Button
                  size="lg"
                  variant="ghost"
                  className="h-11 border border-primary-foreground/30 px-8 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
                  nativeButton={false}
                  render={<Link href="/auth/signin">Sign in instead</Link>}
                />
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
