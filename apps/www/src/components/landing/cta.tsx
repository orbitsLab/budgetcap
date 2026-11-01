import { Button } from '@budgetcap/ui/components/button';
import { ArrowRightIcon } from '@budgetcap/ui/icons';

export function CTA() {
  return (
    <section className="py-20">
      <div className="container max-w-5xl px-4 sm:px-8 mx-auto">
        <div className="rounded-3xl bg-primary text-primary-foreground p-8 sm:p-14 text-center relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/10 rounded-full blur-3xl pointer-events-none" />

          <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight max-w-2xl mx-auto leading-tight">
            Take complete control of your finances today.
          </h2>
          <p className="mt-4 text-primary-foreground/80 max-w-xl mx-auto text-base sm:text-lg">
            Join thousands of individuals and families who eliminated financial
            anxiety using BudgetCap.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button
              size="lg"
              variant="secondary"
              className="h-12 px-8 text-base font-semibold shadow-md gap-2"
              render={
                <a
                  href="http://localhost:3000/register"
                  className="flex items-center gap-2"
                >
                  Get Started for Free <ArrowRightIcon className="size-4" />
                </a>
              }
            />
          </div>
        </div>
      </div>
    </section>
  );
}
