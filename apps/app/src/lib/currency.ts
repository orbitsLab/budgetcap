const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactInrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  notation: 'compact',
  maximumFractionDigits: 1,
});

/**
 * Format an integer paise amount as Indian rupees, using a true minus sign
 * for negative amounts.
 */
export function formatCurrency(
  amountInPaise: number | null | undefined,
): string {
  return inrFormatter.format((amountInPaise ?? 0) / 100).replace('-', '\u2212');
}

/**
 * Format an integer paise amount as short Indian rupees for chart axes.
 */
export function formatCompactCurrency(
  amountInPaise: number | null | undefined,
): string {
  return compactInrFormatter
    .format((amountInPaise ?? 0) / 100)
    .replace('-', '\u2212');
}

/**
 * Convert a rupee amount, typed or numeric, to integer paise. Returns `NaN`
 * when the input is not a number.
 */
export function toPaise(rupees: string | number): number {
  return Math.round(
    (typeof rupees === 'number' ? rupees : Number.parseFloat(rupees)) * 100,
  );
}
