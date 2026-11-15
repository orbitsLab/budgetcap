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
 * Format an integer paise amount as Indian rupees.
 */
export function formatCurrency(
  amountInPaise: number | null | undefined,
): string {
  return inrFormatter.format((amountInPaise ?? 0) / 100);
}

/**
 * Format an integer paise amount as short Indian rupees for chart axes.
 */
export function formatCompactCurrency(
  amountInPaise: number | null | undefined,
): string {
  return compactInrFormatter.format((amountInPaise ?? 0) / 100);
}
