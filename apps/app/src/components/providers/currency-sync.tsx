'use client';

import { Fragment } from 'react';
import { useHousehold } from '@/hooks/use-household';
import { DEFAULT_CURRENCY, setCurrency } from '@/lib/currency';

/**
 * Formats every amount below it in the active household's currency. Children
 * remount when the currency resolves so already-rendered amounts update.
 */
export function CurrencySync({ children }: { children: React.ReactNode }) {
  const householdQuery = useHousehold();
  const currency = householdQuery.data?.currency ?? DEFAULT_CURRENCY;

  // Set during render so children format in the right currency on this pass.
  setCurrency(currency);

  return <Fragment key={currency}>{children}</Fragment>;
}
