import {
  GlobeIcon,
  IndianRupeeIcon,
  LockIcon,
  ZapIcon,
} from '@budgetcap/ui/icons';

const stats = [
  {
    icon: IndianRupeeIcon,
    label: 'Indian Rupees (₹)',
    detail: 'Built for INR',
  },
  { icon: ZapIcon, label: 'Free Forever', detail: 'No credit card' },
  {
    icon: LockIcon,
    label: 'Secure & Private',
    detail: 'Your data stays yours',
  },
  {
    icon: GlobeIcon,
    label: 'Works on all devices',
    detail: 'Mobile & desktop',
  },
];

/** Four short promises in a strip under the hero. */
export function StatsBar() {
  return (
    <div className="border-y bg-muted/30 px-4 py-8">
      <ul className="mx-auto grid max-w-6xl grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8 lg:grid-cols-4">
        {stats.map((stat) => (
          <li key={stat.label} className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-accent-foreground">
              <stat.icon className="size-5" aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold">{stat.label}</span>
              <span className="block text-xs text-muted-foreground">
                {stat.detail}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
