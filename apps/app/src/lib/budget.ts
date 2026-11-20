import type { EnvelopeSetWithData, EnvelopeWithData } from '@/hooks/use-budget';
import type { EnvelopeSetWithEnvelopes } from '@/hooks/use-server-budget';
import { percentOf } from '@/lib/percent';

/** How much of an envelope's money has been used this month. */
export interface EnvelopeUsage {
  /** Rollover, allocation, income and transfers in, in minor units. */
  fundedMinor: number;
  /** Expenses and transfers out, in minor units; `funded - used` is what is left. */
  usedMinor: number;
  /** Share of the funded amount used, 0–100 with 2 decimal places. */
  percent: number;
  /** Whether more was used than the envelope held. */
  over: boolean;
}

/**
 * Measure envelope usage against everything that funded it this month, so
 * rollover and income count toward what can be spent.
 */
export function envelopeUsage(envelope: EnvelopeWithData): EnvelopeUsage {
  const fundedMinor =
    envelope.rolloverMinor +
    envelope.allocatedMinor +
    envelope.incomeMinor +
    envelope.receivedTransferMinor;
  const usedMinor = envelope.spentMinor;
  const over = envelope.availableMinor < 0;
  const percent =
    fundedMinor > 0
      ? Math.min(percentOf(usedMinor, fundedMinor), 100)
      : usedMinor > 0
        ? 100
        : 0;

  return { fundedMinor, usedMinor, percent, over };
}

/** Allocated, spent and left across a set's envelopes. Spent excludes transfers out. */
export function setTotals(set: EnvelopeSetWithData) {
  return set.envelopes.reduce(
    (sum, envelope) => ({
      allocated: sum.allocated + envelope.allocatedMinor,
      spent: sum.spent + envelope.spentMinor - envelope.transferredOutMinor,
      movedOut: sum.movedOut + envelope.transferredOutMinor,
      available: sum.available + envelope.availableMinor,
    }),
    { allocated: 0, spent: 0, movedOut: 0, available: 0 },
  );
}

/** Total default monthly fill of a set's active envelopes. */
export function setDefaultTotal(set: EnvelopeSetWithEnvelopes): number {
  return set.envelopes
    .filter((envelope) => !envelope.isArchived)
    .reduce((sum, envelope) => sum + envelope.initialAmountMinor, 0);
}
