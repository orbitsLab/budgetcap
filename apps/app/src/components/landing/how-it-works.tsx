import {
  CircleCheckIcon,
  FolderOpenIcon,
  UserPlusIcon,
} from '@budgetcap/ui/icons';

const steps = [
  {
    icon: UserPlusIcon,
    title: 'Create your account',
    description:
      "Sign up in under 30 seconds with Google or your email. Set up your household name and you're ready to go.",
  },
  {
    icon: FolderOpenIcon,
    title: 'Set up your envelopes',
    description:
      'Create budget envelopes like Groceries, EMI, Entertainment, Savings. Fill them with your monthly income using the zero-based method.',
  },
  {
    icon: CircleCheckIcon,
    title: 'Track and stay on budget',
    description:
      'Log every transaction. Watch envelopes drain in real-time. When an envelope hits zero — you stop spending. Simple.',
  },
];

/** Three numbered setup steps joined by a line on wide screens. */
export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-16 bg-muted/30 px-4 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-16 text-center">
          <p className="mb-3 text-sm font-semibold tracking-widest text-accent-foreground uppercase">
            How it works
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-5xl">
            Up and running in minutes
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-pretty text-muted-foreground">
            No onboarding calls, no complex setup — just three steps to
            financial clarity.
          </p>
        </div>

        <div className="relative">
          <div
            aria-hidden="true"
            className="absolute top-9 right-[calc(16.67%+2.25rem)] left-[calc(16.67%+2.25rem)] hidden h-px bg-border md:block"
          />
          <ol className="grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className="relative flex flex-col items-center text-center"
              >
                <span className="relative mb-6 flex size-[4.5rem] items-center justify-center rounded-full bg-background ring-4 ring-primary/15">
                  <span className="flex size-full items-center justify-center rounded-full bg-primary/10 text-accent-foreground">
                    <step.icon className="size-6" aria-hidden="true" />
                  </span>
                  <span className="absolute -top-1.5 -right-1.5 flex size-6 items-center justify-center rounded-full bg-primary text-[10px] font-bold tabular-nums text-primary-foreground">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </span>
                <h3 className="mb-2 text-lg font-semibold">{step.title}</h3>
                <p className="max-w-xs text-sm leading-relaxed text-pretty text-muted-foreground">
                  {step.description}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
