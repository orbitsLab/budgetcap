import { getLocale } from '@/lib/currency';

/**
 * Share of `whole` that `part` is, as a percentage rounded to 2 decimal
 * places. Returns 0 when `whole` is not positive.
 */
export function percentOf(part: number, whole: number): number {
  if (whole <= 0) return 0;
  // `|| 0` turns -0 into 0 so it never prints as "−0.00%".
  return Math.round((part / whole) * 10000) / 100 || 0;
}

/** Format a percentage with 2 decimal places, such as `58.23%`. */
export function formatPercent(percent: number): string {
  return `${percent
    .toLocaleString(getLocale(), {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    .replace('-', '−')}%`;
}
