'use client';

import { Badge } from '@budgetcap/ui/components/badge';
import { Button, buttonVariants } from '@budgetcap/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { toast } from '@budgetcap/ui/components/toast';
import { ArrowLeftIcon, CreditCardIcon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { CardAdvice, cardTips } from '@/components/credit-cards/card-advice';
import {
  CardFace,
  CardFaceSkeleton,
  dueInfo,
} from '@/components/credit-cards/card-face';
import { CreditCardForm } from '@/components/credit-cards/credit-card-dialog';
import { UsageBar } from '@/components/credit-cards/credit-card-tile';
import { PayCardDialog } from '@/components/credit-cards/pay-card-dialog';
import {
  DangerZone,
  DangerZoneRow,
  DeleteDialog,
} from '@/components/danger-zone';
import { OverviewCardHeader } from '@/components/dashboard/overview-card-header';
import { TransactionRow } from '@/components/dashboard/recent-transactions';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { ListSkeleton } from '@/components/list-skeleton';
import { PageHeader } from '@/components/page-header';
import {
  type ServerCreditCard,
  useDeleteCreditCard,
  useServerCreditCards,
  useSetCreditCardActive,
} from '@/hooks/use-server-credit-cards';
import {
  type ServerTransaction,
  useServerTransactions,
} from '@/hooks/use-server-transactions';
import {
  cardBrandLabel,
  cardUsage,
  daysUntil,
  formatDaysUntil,
  HEALTHY_USAGE_PERCENT,
  nextDayOfMonth,
  usageBandStyle,
} from '@/lib/credit-cards';
import { formatCurrency } from '@/lib/currency';
import { cardDeleteEffects, transactionCount } from '@/lib/delete-effects';
import { errorMessage } from '@/lib/errors';
import { formatPercent } from '@/lib/percent';
import { formatTransactionDate } from '@/lib/transactions';

/** Latest transactions listed on a card's page. */
const ACTIVITY_ROWS = 8;

/**
 * One credit card's page: the card, its usage and bill dates, the pay
 * action, its details form, latest activity, advice and delete.
 */
export function CreditCardDetailClient({ id }: { id: string }) {
  const { data: cards, isPending, isError, refetch } = useServerCreditCards();
  const transactionsQuery = useServerTransactions();
  const card = cards?.find((item) => item.id === id);

  const activity = useMemo(
    () =>
      (transactionsQuery.data ?? []).filter(
        (transaction) => transaction.creditCardId === id,
      ),
    [transactionsQuery.data, id],
  );

  if (isPending) return <DetailSkeleton />;

  if (isError) {
    return (
      <ErrorState
        message="This card could not be loaded."
        onRetry={() => refetch()}
      />
    );
  }

  if (!card) {
    return (
      <div className="flex flex-col items-center">
        <EmptyState
          variant="cards"
          title="Card not found"
          description="It may have been deleted."
        />
        <Link
          href="/app/cards"
          className={buttonVariants({ variant: 'outline' })}
        >
          <ArrowLeftIcon className="size-4" />
          All cards
        </Link>
      </div>
    );
  }

  return (
    <CardDetail
      card={card}
      activity={activity}
      activityPending={transactionsQuery.isPending}
    />
  );
}

function CardDetail({
  card,
  activity,
  activityPending,
}: {
  card: ServerCreditCard;
  activity: ServerTransaction[];
  activityPending: boolean;
}) {
  const [payOpen, setPayOpen] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={card.name}
        description={`${cardBrandLabel(card.brand)} credit card${card.lastFour ? ` ending in ${card.lastFour}` : ''}${card.isActive ? '' : ' · Inactive'}`}
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2 2xl:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]">
        <CardFace
          card={card}
          className={cn(
            'mx-auto max-w-md lg:max-w-none',
            !card.isActive && 'grayscale',
          )}
        />
        <UsagePanel card={card} onPay={() => setPayOpen(true)} />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium">
              Card details
            </CardTitle>
            <CardDescription>
              Only what is needed to track it. Never your full card number,
              expiry or CVV.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CreditCardForm
              key={[
                card.name,
                card.brand,
                card.lastFour,
                card.creditLimitMinor,
                card.openingOwedMinor,
                card.statementDay,
                card.dueDay,
              ].join('|')}
              card={card}
              inline
            />
          </CardContent>
        </Card>

        <Card>
          <OverviewCardHeader
            title="Activity"
            description="Spending, refunds and bill payments on this card"
            href={`/app/transactions?account=${card.id}`}
            linkLabel="View all"
          />
          <CardContent>
            {activityPending ? (
              <ListSkeleton rows={6} icon />
            ) : activity.length > 0 ? (
              <ul className="divide-y divide-border/60">
                {activity.slice(0, ACTIVITY_ROWS).map((transaction) => (
                  <TransactionRow
                    key={transaction.id}
                    transaction={transaction}
                  />
                ))}
              </ul>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Nothing spent on this card yet.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <CardAdvice tips={cardTips([card], undefined)} />

      <CardDangerZone
        card={card}
        transactions={activity}
        transactionsPending={activityPending}
      />

      <PayCardDialog card={card} open={payOpen} onOpenChange={setPayOpen} />
    </div>
  );
}

/**
 * What the card owes, how much of the limit that uses, the next bill and due
 * dates, and what to pay to get back under 30%.
 */
function UsagePanel({
  card,
  onPay,
}: {
  card: ServerCreditCard;
  onPay: () => void;
}) {
  const usage = cardUsage(card);
  const style = usageBandStyle[usage.band];
  const statementDate = nextDayOfMonth(card.statementDay);
  const due = dueInfo(card);
  const owes = card.owedMinor > 0;

  return (
    <Card className="h-full">
      <CardContent className="@container flex h-full flex-col gap-5">
        <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
          <div>
            <p className="text-xs text-muted-foreground">Owed</p>
            <p className="text-3xl font-semibold tabular-nums tracking-tight sm:text-4xl">
              {formatCurrency(card.owedMinor)}
            </p>
          </div>
          <Badge className={cn('h-6 shrink-0 rounded-full', style.badge)}>
            {formatPercent(usage.percent)} used · {style.label}
          </Badge>
        </div>

        <div className="space-y-2">
          <UsageBar
            segments={[
              { key: card.id, className: style.bar, percent: usage.percent },
            ]}
            label={`${card.name} uses ${formatPercent(usage.percent)} of its limit. The line marks ${HEALTHY_USAGE_PERCENT}%.`}
          />
          <p className="flex justify-between gap-2 text-xs text-muted-foreground tabular-nums">
            <span>{formatCurrency(usage.availableMinor)} available</span>
            <span>of {formatCurrency(card.creditLimitMinor)}</span>
          </p>
        </div>

        <dl className="grid grid-cols-2 border-y border-border/60 py-3 text-sm">
          <div className="space-y-0.5">
            <dt className="text-xs text-muted-foreground">Next bill</dt>
            <dd className="font-medium tabular-nums">
              {formatTransactionDate(statementDate)}
              <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                {formatDaysUntil(daysUntil(statementDate))}
              </span>
            </dd>
          </div>
          <div className="space-y-0.5 border-l border-border/60 pl-4">
            <dt className="text-xs text-muted-foreground">Payment due</dt>
            <dd
              className={cn(
                'font-medium tabular-nums',
                due.urgency === 'soon' && usageBandStyle.fair.text,
                due.urgency === 'now' && 'text-destructive',
              )}
            >
              {formatTransactionDate(due.date)}
              <span
                className={cn(
                  'ml-1.5 text-xs font-normal',
                  due.urgency === 'none' && 'text-muted-foreground',
                )}
              >
                {formatDaysUntil(due.days)}
              </span>
            </dd>
          </div>
        </dl>

        <div className="mt-auto flex flex-col gap-3 @md:flex-row @md:items-center @md:justify-between">
          <p className={cn('text-sm text-pretty', style.text)}>
            {!owes
              ? 'Nothing owed. Pay the full bill each month to keep it interest-free.'
              : usage.toHealthyMinor > 0
                ? `Pay ${formatCurrency(usage.toHealthyMinor)} to bring usage down to ${HEALTHY_USAGE_PERCENT}%.`
                : `Usage is under ${HEALTHY_USAGE_PERCENT}%. Pay the full bill by the due date.`}
          </p>
          <Button className="shrink-0" onClick={onPay} disabled={!owes}>
            Pay bill
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Make the card inactive or active again, and delete it. Deleting a card with
 * transactions deletes those too, after three confirmations.
 */
function CardDangerZone({
  card,
  transactions,
  transactionsPending,
}: {
  card: ServerCreditCard;
  transactions: ServerTransaction[];
  transactionsPending: boolean;
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const setCardActive = useSetCreditCardActive();
  const deleteCard = useDeleteCreditCard();
  const router = useRouter();
  const count = transactions.length;

  function setActive(isActive: boolean) {
    setCardActive.mutate(
      { id: card.id, isActive },
      {
        onSuccess: () =>
          toast.add({
            title: `${card.name} is now ${isActive ? 'active' : 'inactive'}`,
          }),
        onError: (error) =>
          toast.add({
            title: 'Could not update the card',
            description: errorMessage(error),
          }),
      },
    );
  }

  return (
    <DangerZone>
      {card.isActive ? (
        <DangerZoneRow
          title="Make this card inactive"
          description="It won’t be offered when you log spending. You can still pay its bill, and its history stays."
          actionLabel="Make inactive"
          disabled={setCardActive.isPending}
          onAction={() => setActive(false)}
        />
      ) : (
        <DangerZoneRow
          title="Make this card active"
          description="It is offered again when you log spending."
          actionLabel="Make active"
          disabled={setCardActive.isPending}
          onAction={() => setActive(true)}
        />
      )}
      <DangerZoneRow
        title="Delete this card"
        description={
          count > 0
            ? `Its ${transactionCount(count)} are deleted with it. There is no going back.`
            : 'Once you delete a card, there is no going back.'
        }
        actionLabel="Delete card"
        disabled={transactionsPending}
        onAction={() => setDeleteOpen(true)}
      />
      <DeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        noun="card"
        name={card.name}
        icon={<CreditCardIcon />}
        stats={`${formatCurrency(card.owedMinor)} owed · ${transactionCount(count)}`}
        transactionCount={count}
        effects={cardDeleteEffects(card.name, transactions)}
        isPending={deleteCard.isPending}
        onConfirm={(withTransactions) =>
          deleteCard.mutate(
            { id: card.id, withTransactions },
            {
              onSuccess: () => {
                toast.add({ title: `${card.name} deleted` });
                router.push('/app/cards');
              },
              onError: (error) =>
                toast.add({
                  title: 'Could not delete the card',
                  description: errorMessage(error),
                }),
            },
          )
        }
      />
    </DangerZone>
  );
}

/** Loading state shaped like a card's page. */
function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 2xl:grid-cols-[minmax(0,28rem)_minmax(0,1fr)]">
        <CardFaceSkeleton className="mx-auto max-w-md lg:max-w-none" />
        <Card>
          <CardContent className="space-y-5">
            <div className="flex items-end justify-between">
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-10" />
                <Skeleton className="h-10 w-48" />
              </div>
              <Skeleton className="h-6 w-32 rounded-full" />
            </div>
            <Skeleton className="h-2 w-full rounded-full" />
            <div className="grid grid-cols-2 gap-4">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
            <Skeleton className="h-4 w-3/4" />
          </CardContent>
        </Card>
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    </div>
  );
}
