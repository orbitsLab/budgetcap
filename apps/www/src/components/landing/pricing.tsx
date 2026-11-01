import { Button } from '@budgetcap/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { CheckIcon } from '@budgetcap/ui/icons';

const plans = [
  {
    name: 'Starter Household',
    price: '₹0',
    frequency: 'forever free',
    description:
      'Perfect for individuals getting started with digital envelope budgeting.',
    features: [
      'Up to 15 envelopes',
      '2 Linked checking accounts',
      '30-day transaction history',
      'Multi-currency display',
      'Basic spending reports',
    ],
    popular: false,
    cta: 'Start Free',
  },
  {
    name: 'BudgetCap Pro',
    price: '₹349',
    frequency: 'per month',
    description:
      'Supercharge your personal finances with unlimited envelopes and smart cards.',
    features: [
      'Unlimited budget envelopes',
      'Unlimited bank & card accounts',
      'Virtual card generator & limits',
      'AI insights & subscription detector',
      'Spending heatmaps & analytics',
      'Multi-device real-time sync',
    ],
    popular: true,
    cta: 'Start 14-Day Trial',
  },
  {
    name: 'Family Office',
    price: '₹799',
    frequency: 'per month',
    description:
      'Designed for couples and households collaborating on shared savings goals.',
    features: [
      'Everything in Pro plan',
      'Up to 6 household members',
      'Role-based permissions (Owner/Member)',
      'Joint savings envelopes',
      'Priority customer assistance',
      'Custom CSV/Excel export',
    ],
    popular: false,
    cta: 'Get Family Plan',
  },
];

export function Pricing() {
  return (
    <section
      id="pricing"
      className="py-24 bg-muted/20 border-t border-border/60"
    >
      <div className="container max-w-6xl px-4 sm:px-8 mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-4">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
            Transparent, Predictable Pricing
          </h2>
          <p className="text-muted-foreground text-base">
            Zero hidden fees. Pick the plan that fits your household and upgrade
            anytime.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 items-stretch">
          {plans.map((p) => (
            <Card
              key={p.name}
              className={`flex flex-col relative transition-all shadow-sm ${
                p.popular
                  ? 'border-primary shadow-lg shadow-primary/10 scale-105 z-10'
                  : 'border-border/60'
              }`}
            >
              {p.popular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground text-xs font-semibold px-3 py-1 rounded-full shadow-sm">
                  Most Popular
                </div>
              )}
              <CardHeader>
                <CardTitle className="text-xl">{p.name}</CardTitle>
                <CardDescription className="text-xs min-h-[36px]">
                  {p.description}
                </CardDescription>
                <div className="pt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold tracking-tight">
                    {p.price}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {p.frequency}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="flex-1">
                <ul className="space-y-3 text-sm">
                  {p.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2.5">
                      <CheckIcon className="size-4 text-emerald-500 shrink-0" />
                      <span className="text-muted-foreground">{feat}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                <Button
                  className="w-full"
                  variant={p.popular ? 'default' : 'outline'}
                  render={<a href="http://localhost:3000/register">{p.cta}</a>}
                />
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
