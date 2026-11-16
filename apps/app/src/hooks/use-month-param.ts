'use client';

import { useSearchParams } from 'next/navigation';
import { currentMonthKey, isMonthKey, type MonthKey } from '@/lib/dates';
import { replaceQuery } from '@/lib/url';

/**
 * The month selected through the `?month=YYYY-MM` query parameter, falling
 * back to the current month. The setter rewrites the URL in place, without a
 * navigation, and drops the parameter for the current month.
 */
export function useMonthParam(): [MonthKey, (month: MonthKey) => void] {
  const searchParams = useSearchParams();
  const raw = searchParams.get('month');
  const month = isMonthKey(raw) ? raw : currentMonthKey();

  function setMonth(next: MonthKey) {
    const params = new URLSearchParams(window.location.search);
    if (next === currentMonthKey()) params.delete('month');
    else params.set('month', next);
    replaceQuery(params);
  }

  return [month, setMonth];
}
