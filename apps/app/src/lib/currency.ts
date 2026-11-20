/** Currencies a household can record money in. */
export type Currency = 'INR' | 'USD' | 'EUR' | 'GBP';

/** Currency used until the household's own currency is known. */
export const DEFAULT_CURRENCY: Currency = 'INR';

/**
 * Each currency with its display name, unit word, the locale its money and
 * dates are formatted in, and quick-pick amounts in whole units.
 */
export const currencies: {
  value: Currency;
  label: string;
  unit: string;
  locale: string;
  quickAmounts: number[];
}[] = [
  {
    value: 'INR',
    label: 'Indian rupee (INR)',
    unit: 'rupee',
    locale: 'en-IN',
    quickAmounts: [500, 1000, 5000],
  },
  {
    value: 'USD',
    label: 'US dollar (USD)',
    unit: 'dollar',
    locale: 'en-US',
    quickAmounts: [20, 50, 100],
  },
  {
    value: 'EUR',
    label: 'Euro (EUR)',
    unit: 'euro',
    locale: 'en-IE',
    quickAmounts: [20, 50, 100],
  },
  {
    value: 'GBP',
    label: 'British pound (GBP)',
    unit: 'pound',
    locale: 'en-GB',
    quickAmounts: [20, 50, 100],
  },
];

/**
 * Builds the formatters for one currency, plus how many minor units make one
 * whole unit (100 for a currency with 2 decimal places).
 */
function formattersFor(currency: Currency) {
  const option =
    currencies.find((item) => item.value === currency) ?? currencies[0];
  // Intl uses the currency's own number of decimal places.
  const full = new Intl.NumberFormat(option.locale, {
    style: 'currency',
    currency,
  });
  const decimals = full.resolvedOptions().maximumFractionDigits ?? 2;

  return {
    currency,
    option,
    decimals,
    factor: 10 ** decimals,
    full,
    compact: new Intl.NumberFormat(option.locale, {
      style: 'currency',
      currency,
      notation: 'compact',
      maximumFractionDigits: 1,
    }),
  };
}

// The app shows one household at a time, so amounts format in one currency.
let active = formattersFor(DEFAULT_CURRENCY);

/**
 * Set the currency every formatter in the app uses. Called with the active
 * household's currency before its pages render.
 */
export function setCurrency(currency: Currency): void {
  if (active.currency !== currency) active = formattersFor(currency);
}

/** The currency amounts are currently formatted in. */
export function getCurrency(): Currency {
  return active.currency;
}

/** Symbol of the current currency, e.g. `₹` or `$`, for input labels. */
export function currencySymbol(): string {
  return (
    active.full.formatToParts(0).find((part) => part.type === 'currency')
      ?.value ?? active.currency
  );
}

/** Singular word for one unit of the current currency, e.g. `rupee`. */
export function currencyUnit(): string {
  return active.option.unit;
}

/** Locale the current currency's money and dates are formatted in. */
export function getLocale(): string {
  return active.option.locale;
}

/** Quick-pick amounts for the current currency, in whole units. */
export function quickAmounts(): number[] {
  return active.option.quickAmounts;
}

/**
 * Format an integer minor-unit amount in the current currency, using a true
 * minus sign for negative amounts.
 */
export function formatCurrency(amountMinor: number | null | undefined): string {
  return active.full
    .format((amountMinor ?? 0) / active.factor)
    .replace('-', '\u2212');
}

/**
 * Format an integer minor-unit amount in the current currency, shortened for
 * chart axes.
 */
export function formatCompactCurrency(
  amountMinor: number | null | undefined,
): string {
  return active.compact
    .format((amountMinor ?? 0) / active.factor)
    .replace('-', '\u2212');
}

/**
 * Convert a typed or numeric amount in whole currency units to integer minor
 * units. Returns `NaN` when the input is not a number.
 */
export function toMinor(amount: string | number): number {
  return Math.round(
    (typeof amount === 'number' ? amount : Number.parseFloat(amount)) *
      active.factor,
  );
}

/**
 * Convert an integer minor-unit amount to whole currency units as plain
 * text for an input or export, with every decimal place, e.g. `1499.50`.
 */
export function fromMinor(amountMinor: number): string {
  return (amountMinor / active.factor).toFixed(active.decimals);
}
