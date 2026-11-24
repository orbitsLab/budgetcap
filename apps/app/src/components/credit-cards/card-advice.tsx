'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import {
  AlertTriangleIcon,
  CircleCheckIcon,
  InfoIcon,
  type LucideIcon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import type { ServerCreditCard } from '@/hooks/use-server-credit-cards';
import {
  cardUsage,
  HEALTHY_USAGE_PERCENT,
  nextDayOfMonth,
  type UsageBand,
  usageBandStyle,
} from '@/lib/credit-cards';
import { formatCurrency } from '@/lib/currency';
import { formatTransactionDate } from '@/lib/transactions';

export interface CardTip {
  key: string;
  band: UsageBand;
  title: string;
  body: string;
}

const bandIcon: Record<UsageBand, LucideIcon> = {
  good: CircleCheckIcon,
  fair: InfoIcon,
  high: AlertTriangleIcon,
};

/**
 * Advice for the household's cards, most urgent first: owing more than the
 * accounts hold, cards above 30% usage, then paying in full.
 */
export function cardTips(
  cards: ServerCreditCard[],
  /** Money across all accounts; undefined while it loads. */
  accountsTotalMinor: number | undefined,
): CardTip[] {
  const tips: CardTip[] = [];
  const totalOwed = cards.reduce(
    (sum, card) => sum + Math.max(card.owedMinor, 0),
    0,
  );
  if (totalOwed === 0) {
    return [
      {
        key: 'clear',
        band: 'good',
        title: 'Nothing owed on your cards',
        body: `Keep spending under ${HEALTHY_USAGE_PERCENT}% of each limit and pay the full bill by its due date. That keeps the cards interest-free and helps your credit score.`,
      },
    ];
  }

  if (accountsTotalMinor !== undefined && accountsTotalMinor < totalOwed) {
    tips.push({
      key: 'short',
      band: 'high',
      title: 'Your cards owe more than your accounts hold',
      body: `Your accounts hold ${formatCurrency(Math.max(accountsTotalMinor, 0))} and your cards owe ${formatCurrency(totalOwed)}. A bill left unpaid after its due date brings a late fee, interest of around 3–4% a month, and a missed payment on your credit report, which lowers your credit score. Pay at least the minimum due on time, stop new card spending, and ask your bank about turning the bill into an EMI if you cannot clear it.`,
    });
  }

  const risky = cards
    .map((card) => ({ card, usage: cardUsage(card) }))
    .filter(({ usage }) => usage.band !== 'good')
    .sort((a, b) => b.usage.percent - a.usage.percent);

  for (const { card, usage } of risky) {
    const billDate = formatTransactionDate(nextDayOfMonth(card.statementDay));
    tips.push({
      key: `usage-${card.id}`,
      band: usage.band,
      title: `Bring ${card.name} under ${HEALTHY_USAGE_PERCENT}%`,
      body: `It uses ${Math.round(usage.percent)}% of its limit. Pay ${formatCurrency(usage.toHealthyMinor)} before the bill on ${billDate}: banks usually report the amount on your bill, so paying early lowers the usage lenders see. Until then, pay from your accounts instead of this card.`,
    });
  }

  tips.push({
    key: 'full',
    band: risky.length > 0 ? 'fair' : 'good',
    title: 'Pay the full bill, not the minimum',
    body: 'Paying only the minimum due avoids a late fee, but interest is charged on the rest, often 40% a year or more, and new spending loses its interest-free days.',
  });

  return tips;
}

/** List of credit card advice, each tip marked by how urgent it is. */
export function CardAdvice({ tips }: { tips: CardTip[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-medium">
          Keeping your credit score healthy
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="space-y-4">
          {tips.map((tip) => {
            const Icon = bandIcon[tip.band];
            return (
              <li key={tip.key} className="flex gap-3">
                <span
                  className={cn(
                    'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full',
                    usageBandStyle[tip.band].badge,
                  )}
                >
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-medium">{tip.title}</p>
                  <p className="max-w-prose text-sm text-pretty text-muted-foreground">
                    {tip.body}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
