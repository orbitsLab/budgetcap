import { Button } from '@budgetcap/ui/components/button';
import { Card, CardContent } from '@budgetcap/ui/components/card';
import { Progress } from '@budgetcap/ui/components/progress';
import { cn } from '@budgetcap/ui/lib/utils';
import Link from 'next/link';
import { OverviewCardHeader } from '@/components/dashboard/overview-card-header';
import type { OverviewFocus } from '@/components/dashboard/overview-summary';
import { ErrorState } from '@/components/error-state';
import { ListSkeleton } from '@/components/list-skeleton';
import type { EnvelopeSetWithData, EnvelopeWithData } from '@/hooks/use-budget';
import { type EnvelopeUsage, envelopeUsage } from '@/lib/budget';
import { formatCurrency } from '@/lib/currency';
import { currentMonthKey } from '@/lib/dates';
import { formatPercent } from '@/lib/percent';

/** Header line, empty text and sort order for each pick in the overview legend. */
const focusOrder: Record<
  OverviewFocus,
  {
    description: string;
    empty: string;
    amount: (envelope: EnvelopeWithData) => number;
  }
> = {
  spent: {
    description: 'Envelopes with the most spent this month',
    empty: 'Nothing spent from envelopes this month.',
    amount: (envelope) => envelopeUsage(envelope).usedMinor,
  },
  left: {
    description: 'Envelopes with the most left this month',
    empty: 'No money left in envelopes this month.',
    amount: (envelope) => envelope.availableMinor,
  },
};

/**
 * Six envelopes from this month, each with what was used of its money, or
 * how far it is over, and a bar. By default the most used come first, with
 * overspent ones on top; with a focus, the most spent or most left. A row
 * opens the envelope's transactions for the month.
 */
export function BudgetProgress({
  sets,
  focus,
  isPending,
  isError,
  onRetry,
}: {
  sets: EnvelopeSetWithData[] | null | undefined;
  /** Spent or Left picked in the summary card; null for the default order. */
  focus: OverviewFocus | null;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
}) {
  const { envelopes, description } = pickEnvelopes(sets ?? [], focus);
  const order = focus ? focusOrder[focus] : null;
  const month = currentMonthKey();

  return (
    <Card>
      <OverviewCardHeader
        title="Budget progress"
        description={envelopes.length > 0 ? description : undefined}
        href="/app/budget"
        linkLabel="View budget"
      />
      <CardContent>
        {isError ? (
          <ErrorState
            message="The budget could not be loaded."
            onRetry={onRetry}
          />
        ) : isPending ? (
          <ListSkeleton rows={6} detail={false} bar divided={false} />
        ) : envelopes.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-muted-foreground">
              {order?.empty ?? 'No envelopes with allocations this month.'}
            </p>
            <Button
              size="sm"
              variant="outline"
              className="mt-3 text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
              nativeButton={false}
              render={<Link href="/app/budget" />}
            >
              Set up budget
            </Button>
          </div>
        ) : (
          <ul className="space-y-1">
            {envelopes.map(({ envelope, usage }) => (
              <ProgressRow
                key={envelope.id}
                envelope={envelope}
                usage={usage}
                showLeft={focus === 'left'}
                month={month}
              />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * The six envelopes to show and the header line: the most spent or most
 * left for a focus, otherwise the most used with overspent ones first.
 */
function pickEnvelopes(
  sets: EnvelopeSetWithData[],
  focus: OverviewFocus | null,
): {
  envelopes: { envelope: EnvelopeWithData; usage: EnvelopeUsage }[];
  description: React.ReactNode;
} {
  const used = sets
    .flatMap((set) => set.envelopes)
    .map((envelope) => ({ envelope, usage: envelopeUsage(envelope) }))
    .filter(({ usage }) => usage.fundedMinor > 0 || usage.usedMinor > 0);

  if (focus) {
    const order = focusOrder[focus];
    return {
      envelopes: used
        .filter(({ envelope }) => order.amount(envelope) > 0)
        .toSorted((a, b) => order.amount(b.envelope) - order.amount(a.envelope))
        .slice(0, 6),
      description: order.description,
    };
  }

  const overspent = used.filter(({ usage }) => usage.over).length;
  return {
    envelopes: used
      .toSorted(
        (a, b) =>
          Number(b.usage.over) - Number(a.usage.over) ||
          b.usage.percent - a.usage.percent,
      )
      .slice(0, 6),
    description:
      overspent > 0 ? (
        <span className="text-destructive">
          {overspent} {overspent === 1 ? 'envelope' : 'envelopes'} overspent
        </span>
      ) : (
        'Most used envelopes this month'
      ),
  };
}

/** Usage line for a row: how far it is over, what is left, or what was used. */
function usageText(
  envelope: EnvelopeWithData,
  usage: EnvelopeUsage,
  showLeft: boolean,
): string {
  if (usage.over) return `Over by ${formatCurrency(-envelope.availableMinor)}`;
  if (showLeft) {
    return `${formatCurrency(envelope.availableMinor)} left of ${formatCurrency(usage.fundedMinor)}`;
  }
  return `${formatCurrency(usage.usedMinor)} of ${formatCurrency(usage.fundedMinor)}`;
}

/** One envelope: name, usage line and a bar with its percentage used. */
function ProgressRow({
  envelope,
  usage,
  showLeft,
  month,
}: {
  envelope: EnvelopeWithData;
  usage: EnvelopeUsage;
  showLeft: boolean;
  month: string;
}) {
  return (
    <li>
      <Link
        href={`/app/transactions?envelope=${envelope.id}&month=${month}`}
        className="-mx-2 block space-y-1.5 rounded-md px-2 py-2 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span className="flex items-baseline justify-between gap-3">
          <span className="min-w-0 truncate text-sm font-medium">
            {envelope.name}
          </span>
          <span
            className={cn(
              'shrink-0 text-xs tabular-nums',
              usage.over
                ? 'font-medium text-destructive'
                : 'text-muted-foreground',
            )}
          >
            {usageText(envelope, usage, showLeft)}
          </span>
        </span>
        <span className="flex items-center gap-3">
          <Progress
            value={usage.percent}
            aria-label={`${envelope.name} used`}
            className={cn(
              'flex-1 [&_[data-slot=progress-track]]:h-1.5',
              usage.over && '[&_[data-slot=progress-indicator]]:bg-destructive',
            )}
          />
          <span className="w-14 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
            {formatPercent(usage.percent)}
          </span>
        </span>
      </Link>
    </li>
  );
}
