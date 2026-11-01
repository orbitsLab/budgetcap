import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import {
  ChartAreaIcon,
  CreditCardIcon,
  SendIcon,
  ShieldCheckIcon,
  SparklesIcon,
  WalletIcon,
} from '@budgetcap/ui/icons';

const features = [
  {
    icon: WalletIcon,
    title: 'Envelope Budgeting System',
    description:
      'Assign every rupee to a dedicated purpose before you spend it. Watch surplus flow smoothly without stress.',
  },
  {
    icon: CreditCardIcon,
    title: 'Smart Virtual Cards',
    description:
      'Issue single-use or merchant-locked virtual cards with adjustable spend limits and instant freezing controls.',
  },
  {
    icon: ChartAreaIcon,
    title: 'Visual Spending Analytics',
    description:
      'Heatmaps, month-over-month comparisons, and category donuts show you spending velocity at a single glance.',
  },
  {
    icon: SendIcon,
    title: 'Frictionless Transfers',
    description:
      'Execute instant peer transfers, split grocery bills, and reconcile account balances automatically.',
  },
  {
    icon: SparklesIcon,
    title: 'AI Anomaly & Subscription Detector',
    description:
      'Identify forgotten subscriptions and unusual charge spikes with privacy-preserving machine intelligence.',
  },
  {
    icon: ShieldCheckIcon,
    title: 'Bank-Grade Security',
    description:
      'Hardware-backed encryption, multi-household isolation, and full self-hosted database control.',
  },
];

export function Features() {
  return (
    <section id="features" className="py-24">
      <div className="container max-w-6xl px-4 sm:px-8 mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Designed for Financial Clarity
          </h2>
          <p className="text-muted-foreground text-base">
            Everything you need to master your personal economy without
            spreadsheets or complex accounting degrees.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <Card
                key={feat.title}
                className="border-border/60 hover:border-primary/50 transition-colors shadow-sm"
              >
                <CardHeader>
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary mb-3">
                    <Icon className="size-6" />
                  </div>
                  <CardTitle className="text-xl">{feat.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm leading-relaxed text-muted-foreground">
                    {feat.description}
                  </CardDescription>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
