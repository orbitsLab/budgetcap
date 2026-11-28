import {
  Building2Icon,
  ChartPieIcon,
  ShieldIcon,
  TrendingUpIcon,
  UsersIcon,
  WalletIcon,
} from '@budgetcap/ui/icons';

const features = [
  {
    icon: WalletIcon,
    title: 'Envelope Budgeting',
    description:
      "Allocate every rupee into virtual envelopes before you spend. When an envelope is empty, you stop spending — that's the zero-based magic.",
  },
  {
    icon: ChartPieIcon,
    title: 'Visual Spending Reports',
    description:
      'See exactly where every rupee went each month with clean charts. Spot patterns, find leaks, and make smarter decisions.',
  },
  {
    icon: Building2Icon,
    title: 'Multiple Accounts',
    description:
      'Link your savings, current, and cash accounts. Track balances across all of them from one unified dashboard.',
  },
  {
    icon: TrendingUpIcon,
    title: 'Income Tracking',
    description:
      'Log salary, freelance income, or any inflow. Know your total income vs outgoing at a glance every month.',
  },
  {
    icon: ShieldIcon,
    title: 'Secure Google Sign-in',
    description:
      'Sign up in seconds with your Google account. No passwords to remember — unless you want to set one.',
  },
  {
    icon: UsersIcon,
    title: 'Household Budgeting',
    description:
      'Budget together as a family. Shared envelopes, shared visibility — so everyone is on the same financial page.',
  },
];

/** Six features in a grid under a section heading. */
export function Features() {
  return (
    <section id="features" className="scroll-mt-16 px-4 py-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-16 text-center">
          <p className="mb-3 text-sm font-semibold tracking-widest text-accent-foreground uppercase">
            Everything you need
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-5xl">
            Built for real Indian households
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-pretty text-muted-foreground">
            No jargon, no complexity — just a simple, powerful system for
            telling your money where to go.
          </p>
        </div>

        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <li
              key={feature.title}
              className="rounded-2xl bg-card p-6 ring-1 ring-foreground/10 transition-[translate,box-shadow] duration-300 hover:shadow-[0_16px_32px_-20px_rgb(0_0_0/0.35)] motion-safe:hover:-translate-y-1"
            >
              <span className="mb-5 inline-flex size-11 items-center justify-center rounded-xl bg-primary/10 text-accent-foreground">
                <feature.icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mb-2 font-semibold">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {feature.description}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
