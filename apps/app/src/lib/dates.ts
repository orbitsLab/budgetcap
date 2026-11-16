/**
 * Today's local calendar date as `YYYY-MM-DD`, for date inputs.
 */
export function todayInputValue(): string {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}

/**
 * Convert a `YYYY-MM-DD` input value to an ISO timestamp at local noon, so the
 * stored UTC date matches the calendar day the user picked.
 */
export function toNoonIso(value: string): string {
  return new Date(`${value}T12:00:00`).toISOString();
}

/** `YYYY-MM` key for a calendar month. */
export type MonthKey = `${number}-${string}`;

const MONTH_KEY = /^(\d{4})-(0[1-9]|1[0-2])$/;

/** The current local month as `YYYY-MM`. */
export function currentMonthKey(): MonthKey {
  return todayInputValue().slice(0, 7) as MonthKey;
}

/** Whether a string is a valid `YYYY-MM` month key. */
export function isMonthKey(
  value: string | null | undefined,
): value is MonthKey {
  return !!value && MONTH_KEY.test(value);
}

/** Splits a `YYYY-MM` key into a full year and a 1-based month. */
export function parseMonthKey(key: MonthKey): { year: number; month: number } {
  const [year, month] = key.split('-').map(Number);
  return { year, month };
}

/** Builds a `YYYY-MM` key from a full year and a 1-based month. */
export function toMonthKey(year: number, month: number): MonthKey {
  return `${year}-${String(month).padStart(2, '0')}` as MonthKey;
}

/** The month `offset` months before (negative) or after (positive) `key`. */
export function shiftMonthKey(key: MonthKey, offset: number): MonthKey {
  const { year, month } = parseMonthKey(key);
  const date = new Date(year, month - 1 + offset, 1);
  return toMonthKey(date.getFullYear(), date.getMonth() + 1);
}

const longMonth = new Intl.DateTimeFormat('en-IN', {
  month: 'long',
  year: 'numeric',
});
const shortMonth = new Intl.DateTimeFormat('en-IN', {
  month: 'short',
  year: 'numeric',
});
const monthOnly = new Intl.DateTimeFormat('en-IN', { month: 'short' });

/**
 * Label for a month key: `November 2026` (long), `Nov 2026` (short) or `Nov`
 * (month).
 */
export function formatMonthKey(
  key: MonthKey,
  style: 'long' | 'short' | 'month' = 'long',
): string {
  const { year, month } = parseMonthKey(key);
  const formatter =
    style === 'long' ? longMonth : style === 'short' ? shortMonth : monthOnly;
  return formatter.format(new Date(year, month - 1, 1));
}

const dayAndMonth = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
});

/** `today`, `yesterday`, `3 days ago` within a week, otherwise `12 Oct`. */
export function formatDaysAgo(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const startOf = (value: Date) =>
    new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
  const days = Math.round((startOf(now) - startOf(date)) / 86_400_000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  return dayAndMonth.format(date);
}
