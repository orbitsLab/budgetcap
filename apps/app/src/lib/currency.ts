export type SupportedCurrency = 'INR' | 'USD' | 'EUR' | 'GBP';

export interface CurrencyConfig {
  code: SupportedCurrency;
  symbol: string;
  name: string;
  subunitRatio: number; // e.g. 100 for paise/cents
}

export const SUPPORTED_CURRENCIES: Record<SupportedCurrency, CurrencyConfig> = {
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', subunitRatio: 100 },
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', subunitRatio: 100 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', subunitRatio: 100 },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', subunitRatio: 100 },
};

const CURRENCY_STORAGE_KEY = 'budgetcap_currency';

/**
 * Get active currency code from local storage or default to INR
 */
export function getActiveCurrency(): SupportedCurrency {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(
      CURRENCY_STORAGE_KEY,
    ) as SupportedCurrency;
    if (saved && SUPPORTED_CURRENCIES[saved]) {
      return saved;
    }
  }
  return 'INR';
}

/**
 * Set active currency code in local storage
 */
export function setActiveCurrency(currency: SupportedCurrency): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(CURRENCY_STORAGE_KEY, currency);
    window.dispatchEvent(new Event('budgetcap_currency_change'));
  }
}

/**
 * Format an integer subunit amount (paise / cents) into human-readable currency string.
 * @param amountInSubunit Amount in integer subunit (e.g. 1050 paise -> ₹10.50)
 * @param currencyCode Optional override for currency code
 */
export function formatCurrency(
  amountInSubunit: number | null | undefined,
  currencyCode?: SupportedCurrency,
): string {
  if (
    amountInSubunit === null ||
    amountInSubunit === undefined ||
    Number.isNaN(amountInSubunit)
  ) {
    return '0.00';
  }

  const active = currencyCode || getActiveCurrency();
  const config = SUPPORTED_CURRENCIES[active] || SUPPORTED_CURRENCIES.INR;
  const majorUnits = amountInSubunit / config.subunitRatio;

  try {
    return new Intl.NumberFormat(active === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: config.code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(majorUnits);
  } catch {
    return `${config.symbol}${majorUnits.toFixed(2)}`;
  }
}

/**
 * Format major amount (already in rupees/dollars) into currency string
 */
export function formatMajorCurrency(
  majorAmount: number | null | undefined,
  currencyCode?: SupportedCurrency,
): string {
  if (
    majorAmount === null ||
    majorAmount === undefined ||
    Number.isNaN(majorAmount)
  ) {
    return '0.00';
  }
  const subunit = Math.round(majorAmount * 100);
  return formatCurrency(subunit, currencyCode);
}
