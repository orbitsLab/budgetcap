import type { EnvelopeSetWithData, EnvelopeWithData } from '@/hooks/use-budget';
import type { EnvelopeSetWithEnvelopes } from '@/hooks/use-server-budget';
import { percentOf } from '@/lib/percent';

/** How much of an envelope's money has been used this month. */
export interface EnvelopeUsage {
  /** Rollover, allocation, income and transfers in, in paise. */
  fundedPaise: number;
  /** Expenses and transfers out, in paise; `funded - used` is what is left. */
  usedPaise: number;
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
  const fundedPaise =
    envelope.rolloverPaise +
    envelope.allocatedPaise +
    envelope.incomePaise +
    envelope.receivedTransferPaise;
  const usedPaise = envelope.spentPaise;
  const over = envelope.availablePaise < 0;
  const percent =
    fundedPaise > 0
      ? Math.min(percentOf(usedPaise, fundedPaise), 100)
      : usedPaise > 0
        ? 100
        : 0;

  return { fundedPaise, usedPaise, percent, over };
}

/** Allocated, spent and left across a set's envelopes. Spent excludes transfers out. */
export function setTotals(set: EnvelopeSetWithData) {
  return set.envelopes.reduce(
    (sum, envelope) => ({
      allocated: sum.allocated + envelope.allocatedPaise,
      spent: sum.spent + envelope.spentPaise - envelope.transferredOutPaise,
      movedOut: sum.movedOut + envelope.transferredOutPaise,
      available: sum.available + envelope.availablePaise,
    }),
    { allocated: 0, spent: 0, movedOut: 0, available: 0 },
  );
}

/** Total default monthly fill of a set's active envelopes. */
export function setDefaultTotal(set: EnvelopeSetWithEnvelopes): number {
  return set.envelopes
    .filter((envelope) => !envelope.isArchived)
    .reduce((sum, envelope) => sum + envelope.initialAmountInPaise, 0);
}
