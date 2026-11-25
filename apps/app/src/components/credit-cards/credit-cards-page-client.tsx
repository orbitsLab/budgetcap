'use client';

import { useState } from 'react';
import { CardAdvice, cardTips } from '@/components/credit-cards/card-advice';
import { AddCreditCard } from '@/components/credit-cards/credit-card-dialog';
import {
  CreditCardTile,
  CreditCardTileSkeleton,
  UsageBar,
} from '@/components/credit-cards/credit-card-tile';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { InactiveSection } from '@/components/inactive-section';
import { PageHeader } from '@/components/page-header';
import {
  SummaryCard,
  SummaryCardSkeleton,
  SummaryDot,
  SummaryHeadline,
  SummaryLegend,
  SummaryLegendButton,
  SummaryLegendRow,
  SummaryPill,
} from '@/components/summary-card';
import { useServerAccounts } from '@/hooks/use-server-accounts';
import {
  type ServerCreditCard,
  useServerCreditCards,
} from '@/hooks/use-server-credit-cards';
import {
  cardUsage,
  HEALTHY_USAGE_PERCENT,
  type UsageBand,
  usageBandStyle,
} from '@/lib/credit-cards';
import { formatCurrency } from '@/lib/currency';
import { formatPercent, percentOf } from '@/lib/percent';

const tileSkeletons = ['card-1', 'card-2', 'card-3'];

/** Usage bands in legend order, with the range each one covers. */
const bands: { value: UsageBand; range: string }[] = [
  { value: 'good', range: `up to ${HEALTHY_USAGE_PERCENT}%` },
  { value: 'fair', range: '30–50%' },
  { value: 'high', range: 'over 50%' },
];

/**
 * Credit cards page: totals, one tile per card, and advice. Picking a usage
 * band in the summary shows only the cards in it.
 */
export function CreditCardsPageClient() {
  const [band, setBand] = useState<UsageBand | null>(null);
  const { data: cards, isPending, isError, refetch } = useServerCreditCards();
  const accountsQuery = useServerAccounts();

  const accountsTotalMinor = accountsQuery.data?.reduce(
    (sum, account) => sum + account.balanceMinor,
    0,
  );
  const tips = cards ? cardTips(cards, accountsTotalMinor) : [];
  const urgent = tips.some((tip) => tip.band === 'high');
  const visible = (cards ?? []).filter(
    (card) => !band || cardUsage(card).band === band,
  );
  const inactive = visible.filter((card) => !card.isActive);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Credit cards"
        description="Borrowed money, tracked apart from your accounts."
        actions={<AddCreditCard />}
      />

      {isPending && (
        <>
          <SummaryCardSkeleton stats={3} legend={3} />
          <div className="@container">
            <div className="grid grid-cols-1 gap-x-5 gap-y-8 @md:grid-cols-2 @3xl:grid-cols-3 @7xl:grid-cols-4">
              {tileSkeletons.map((key) => (
                <CreditCardTileSkeleton key={key} />
              ))}
            </div>
          </div>
        </>
      )}

      {isError && (
        <ErrorState
          message="Credit cards could not be loaded."
          onRetry={() => refetch()}
        />
      )}

      {!isPending && !isError && cards && cards.length === 0 && (
        <EmptyState
          variant="cards"
          title="No credit cards yet"
          description="Add a card to see how much of its limit you use and when each bill is due."
        />
      )}

      {!isPending && !isError && cards && cards.length > 0 && (
        <>
          <CardsSummary
            cards={cards}
            selectedBand={band}
            onSelectBand={(value) =>
              setBand((current) => (current === value ? null : value))
            }
            onClearBand={() => setBand(null)}
          />
          {urgent && !band && <CardAdvice tips={tips} />}
          <TileGrid cards={visible.filter((card) => card.isActive)} />
          {inactive.length > 0 && (
            <InactiveSection
              count={inactive.length}
              description="Not offered when you log spending. You can still pay their bills, and what they owe still counts."
            >
              <TileGrid cards={inactive} />
            </InactiveSection>
          )}
          {!urgent && !band && <CardAdvice tips={tips} />}
        </>
      )}
    </div>
  );
}

/**
 * Total owed across cards, overall usage against all limits, what is left,
 * and what it takes to bring every card under 30%. The bar and legend split
 * what is owed by usage band; picking a band filters the cards below.
 */
function CardsSummary({
  cards,
  selectedBand,
  onSelectBand,
  onClearBand,
}: {
  cards: ServerCreditCard[];
  selectedBand: UsageBand | null;
  onSelectBand: (band: UsageBand) => void;
  onClearBand: () => void;
}) {
  const owedMinor = cards.reduce((sum, card) => sum + card.owedMinor, 0);
  const creditLimitMinor = cards.reduce(
    (sum, card) => sum + card.creditLimitMinor,
    0,
  );
  const usage = cardUsage({ owedMinor, creditLimitMinor });
  const style = usageBandStyle[usage.band];
  // One maxed-out card hurts even when all cards together look fine.
  const toHealthyMinor = cards.reduce(
    (sum, card) => sum + cardUsage(card).toHealthyMinor,
    0,
  );
  const groups = bands
    .map((option) => {
      const members = cards.filter(
        (card) => cardUsage(card).band === option.value,
      );
      return {
        ...option,
        count: members.length,
        owedMinor: members.reduce(
          (sum, card) => sum + Math.max(card.owedMinor, 0),
          0,
        ),
      };
    })
    .filter((group) => group.count > 0);
  const onClear = selectedBand ? onClearBand : undefined;

  const stats = [
    { label: 'Total limit', value: formatCurrency(creditLimitMinor) },
    { label: 'Available', value: formatCurrency(usage.availableMinor) },
    {
      label: `To get each card under ${HEALTHY_USAGE_PERCENT}%`,
      value: formatCurrency(toHealthyMinor),
    },
  ];

  return (
    <SummaryCard onClear={onClear}>
      <SummaryHeadline
        label={
          <>
            Owed · {cards.length} {cards.length === 1 ? 'card' : 'cards'}
          </>
        }
        minor={owedMinor}
        onClear={onClear}
        pill={
          <SummaryPill tone="neutral" className={style.badge}>
            {formatPercent(usage.percent)} of limits used · {style.label}
          </SummaryPill>
        }
      >
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:flex lg:gap-8">
          {stats.map((stat) => (
            <div key={stat.label} className="space-y-0.5">
              <dt className="text-xs text-muted-foreground">{stat.label}</dt>
              <dd className="text-sm font-medium tabular-nums">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </SummaryHeadline>
      <div className="space-y-3">
        <UsageBar
          segments={groups.map((group) => ({
            key: group.value,
            className: usageBandStyle[group.value].bar,
            percent: percentOf(group.owedMinor, creditLimitMinor),
            dimmed: Boolean(selectedBand && selectedBand !== group.value),
          }))}
          label={`All cards use ${formatPercent(usage.percent)} of their limits. The line marks ${HEALTHY_USAGE_PERCENT}%.`}
        />
        <SummaryLegend className="2xl:grid-cols-3">
          {groups.map((group) => (
            <li key={group.value}>
              <SummaryLegendButton
                selected={selectedBand === group.value}
                onClick={() => onSelectBand(group.value)}
              >
                <SummaryLegendRow
                  leading={
                    <SummaryDot color={usageBandStyle[group.value].bar} />
                  }
                  label={
                    <>
                      {usageBandStyle[group.value].label}
                      <span className="ml-1.5 text-xs text-muted-foreground max-[380px]:hidden">
                        {group.range}
                      </span>
                    </>
                  }
                  amount={formatCurrency(group.owedMinor)}
                  detail={`${group.count} ${group.count === 1 ? 'card' : 'cards'}`}
                  detailClassName="w-14 text-right text-xs text-muted-foreground"
                />
              </SummaryLegendButton>
            </li>
          ))}
        </SummaryLegend>
      </div>
    </SummaryCard>
  );
}

/** Card tiles in a grid that fits the space it has. */
function TileGrid({ cards }: { cards: ServerCreditCard[] }) {
  if (cards.length === 0) return null;
  return (
    <div className="@container">
      <div className="grid grid-cols-1 gap-x-5 gap-y-8 @md:grid-cols-2 @3xl:grid-cols-3 @7xl:grid-cols-4">
        {cards.map((card) => (
          <CreditCardTile key={card.id} card={card} />
        ))}
      </div>
    </div>
  );
}
