import type {
  CardBrand,
  ServerCreditCard,
} from '@/hooks/use-server-credit-cards';
import { percentOf } from '@/lib/percent';

/** Each card network with its label, in display order. */
export const cardBrands: { value: CardBrand; label: string }[] = [
  { value: 'VISA', label: 'Visa' },
  { value: 'MASTERCARD', label: 'Mastercard' },
  { value: 'RUPAY', label: 'RuPay' },
  { value: 'AMEX', label: 'American Express' },
  { value: 'DINERS', label: 'Diners Club' },
  { value: 'DISCOVER', label: 'Discover' },
  { value: 'OTHER', label: 'Other' },
];

/** Label for a card network. */
export function cardBrandLabel(brand: CardBrand): string {
  return cardBrands.find((option) => option.value === brand)?.label ?? 'Other';
}

/** Usage at or below this share of the limit is healthy for a credit score. */
export const HEALTHY_USAGE_PERCENT = 30;
/** Usage above this share of the limit is high. */
export const HIGH_USAGE_PERCENT = 50;

/** How risky a card's usage is: good ≤ 30%, fair ≤ 50%, high above. */
export type UsageBand = 'good' | 'fair' | 'high';

/** Text, bar and badge colours per band, from the theme's green and red. */
export const usageBandStyle: Record<
  UsageBand,
  { label: string; text: string; bar: string; badge: string }
> = {
  good: {
    label: 'Healthy',
    text: 'text-accent-foreground',
    bar: 'bg-primary',
    badge: 'bg-primary/10 text-accent-foreground',
  },
  fair: {
    label: 'Getting high',
    text: 'text-orange-700 dark:text-orange-400',
    bar: 'bg-orange-500',
    badge: 'bg-orange-500/10 text-orange-700 dark:text-orange-400',
  },
  high: {
    label: 'Too high',
    text: 'text-destructive',
    bar: 'bg-destructive',
    badge: 'bg-destructive/10 text-destructive',
  },
};

/** Band for a usage percentage. */
export function usageBand(percent: number): UsageBand {
  if (percent <= HEALTHY_USAGE_PERCENT) return 'good';
  if (percent <= HIGH_USAGE_PERCENT) return 'fair';
  return 'high';
}

export interface CardUsage {
  /** Share of the limit owed, 0 when nothing is owed. */
  percent: number;
  band: UsageBand;
  /** Limit left to spend; never below zero. */
  availableMinor: number;
  /** Payment that brings usage down to 30%; 0 when already there. */
  toHealthyMinor: number;
}

/** Usage figures for an owed amount against a credit limit. */
export function cardUsage({
  owedMinor,
  creditLimitMinor,
}: Pick<ServerCreditCard, 'owedMinor' | 'creditLimitMinor'>): CardUsage {
  const owed = Math.max(owedMinor, 0);
  const percent = percentOf(owed, creditLimitMinor);
  const healthyOwed = Math.floor(
    (creditLimitMinor * HEALTHY_USAGE_PERCENT) / 100,
  );
  return {
    percent,
    band: usageBand(percent),
    availableMinor: Math.max(creditLimitMinor - owed, 0),
    toHealthyMinor: Math.max(owed - healthyOwed, 0),
  };
}

/**
 * Next date on or after `from` that falls on `day` of the month. Months
 * without that day use their last day, so 31 means the 30th in November.
 */
export function nextDayOfMonth(day: number, from = new Date()): Date {
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  for (let offset = 0; offset < 2; offset += 1) {
    const year = start.getFullYear();
    const month = start.getMonth() + offset;
    const lastDay = new Date(year, month + 1, 0).getDate();
    const candidate = new Date(year, month, Math.min(day, lastDay));
    if (candidate >= start) return candidate;
  }
  // Unreachable: the second month always has a matching day after `start`.
  return start;
}

/** Whole days from today to `date`; 0 when it is today. */
export function daysUntil(date: Date, now = new Date()): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((date.getTime() - today.getTime()) / 86_400_000);
}

/** `today`, `tomorrow` or `in 5 days`. */
export function formatDaysUntil(days: number): string {
  if (days <= 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${days} days`;
}

/** Prefix that marks a credit card in a select that also lists accounts. */
const CARD_SOURCE_PREFIX = 'card:';

/** Select value for paying with a credit card. */
export function cardSourceValue(creditCardId: string): string {
  return `${CARD_SOURCE_PREFIX}${creditCardId}`;
}

/** Select options for paying from an account or a credit card. */
export function paymentSourceItems(
  accounts: { id: string; label: string }[],
  cards: Pick<ServerCreditCard, 'id' | 'name'>[],
): { value: string; label: string }[] {
  return [
    ...accounts.map((account) => ({ value: account.id, label: account.label })),
    ...cards.map((card) => ({
      value: cardSourceValue(card.id),
      label: `${card.name} (credit card)`,
    })),
  ];
}

/** Splits a payment-source select value into an account or a card id. */
export function splitPaymentSource(value: string): {
  accountId: string | null;
  creditCardId: string | null;
} {
  if (!value) return { accountId: null, creditCardId: null };
  if (value.startsWith(CARD_SOURCE_PREFIX)) {
    return {
      accountId: null,
      creditCardId: value.slice(CARD_SOURCE_PREFIX.length),
    };
  }
  return { accountId: value, creditCardId: null };
}
