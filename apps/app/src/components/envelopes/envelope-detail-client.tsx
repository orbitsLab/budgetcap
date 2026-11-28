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
import { Progress } from '@budgetcap/ui/components/progress';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { toast } from '@budgetcap/ui/components/toast';
import {
  ArrowLeftIcon,
  CalendarIcon,
  MailIcon,
  PlusIcon,
  TargetIcon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import {
  DangerZone,
  DangerZoneRow,
  DeleteDialog,
} from '@/components/danger-zone';
import { OverviewCardHeader } from '@/components/dashboard/overview-card-header';
import { TransactionRow } from '@/components/dashboard/recent-transactions';
import { EmptyState } from '@/components/empty-state';
import { EnvelopeForm } from '@/components/envelopes/envelope-page-client';
import { EnvelopeSpendingChart } from '@/components/envelopes/envelope-spending-chart';
import { ErrorState } from '@/components/error-state';
import { AddFundsDialog, GoalForm } from '@/components/goals/goal-forms';
import { ListSkeleton } from '@/components/list-skeleton';
import { openLogTransaction } from '@/components/log-transaction-dialog';
import { PageHeader } from '@/components/page-header';
import {
  type EnvelopeWithData,
  useDeleteEnvelope,
  useUpdateEnvelope,
} from '@/hooks/use-budget';
import {
  type Envelope,
  type EnvelopeSetWithEnvelopes,
  useServerBudget,
  useServerEnvelopeSets,
} from '@/hooks/use-server-budget';
import {
  type ServerTransaction,
  useServerTransactions,
} from '@/hooks/use-server-transactions';
import { envelopeUsage } from '@/lib/budget';
import { formatCurrency, fromMinor } from '@/lib/currency';
import { envelopeDeleteEffects, transactionCount } from '@/lib/delete-effects';
import { errorMessage } from '@/lib/errors';
import { goalProgress } from '@/lib/goals';
import { formatPercent } from '@/lib/percent';
import { formatTransactionDate } from '@/lib/transactions';

/** Latest transactions listed on an envelope's page. */
const ACTIVITY_ROWS = 8;
/** Months of spending in the chart. */
const HISTORY_MONTHS = 12;

/** The list page an envelope's page belongs to: goals have their own. */
type Section = 'envelopes' | 'goals';

/**
 * One envelope's or goal's page: this month's money, spending over the past
 * year, goal progress for a goal, its details form, latest activity, archive
 * and delete.
 */
export function EnvelopeDetailClient({
  id,
  section,
}: {
  id: string;
  section: Section;
}) {
  const setsQuery = useServerEnvelopeSets();
  const budgetQuery = useServerBudget();
  const transactionsQuery = useServerTransactions();

  const set = setsQuery.data?.find((item) =>
    item.envelopes.some((envelope) => envelope.id === id),
  );
  const envelope = set?.envelopes.find((item) => item.id === id);
  // This month's figures; archived envelopes are left out of the budget.
  const month = budgetQuery.data
    ?.flatMap((item) => item.envelopes)
    .find((item) => item.id === id);

  const transactions = useMemo(
    () =>
      (transactionsQuery.data ?? []).filter(
        (transaction) =>
          transaction.envelopeId === id || transaction.toEnvelopeId === id,
      ),
    [transactionsQuery.data, id],
  );

  if (setsQuery.isPending || budgetQuery.isPending) return <DetailSkeleton />;

  if (setsQuery.isError || budgetQuery.isError) {
    return (
      <ErrorState
        message="This envelope could not be loaded."
        onRetry={() => {
          setsQuery.refetch();
          budgetQuery.refetch();
        }}
      />
    );
  }

  if (!set || !envelope) {
    return (
      <div className="flex flex-col items-center">
        <EmptyState
          variant="budgets"
          title={section === 'goals' ? 'Goal not found' : 'Envelope not found'}
          description="It may have been deleted."
        />
        <Link
          href={`/${section}`}
          className={buttonVariants({ variant: 'outline' })}
        >
          <ArrowLeftIcon className="size-4" />
          {section === 'goals' ? 'All goals' : 'All envelopes'}
        </Link>
      </div>
    );
  }

  return (
    <EnvelopeDetail
      set={set}
      envelope={envelope}
      month={month}
      section={section}
      transactions={transactions}
      transactionsPending={transactionsQuery.isPending}
    />
  );
}

function EnvelopeDetail({
  set,
  envelope,
  month,
  section,
  transactions,
  transactionsPending,
}: {
  set: EnvelopeSetWithEnvelopes;
  envelope: Envelope;
  /** This month's figures; undefined for an archived envelope. */
  month: EnvelopeWithData | undefined;
  section: Section;
  /** Transactions from or into this envelope, newest first. */
  transactions: ServerTransaction[];
  transactionsPending: boolean;
}) {
  const [funding, setFunding] = useState(false);
  const isGoal = envelope.isGoal && month !== undefined;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={envelope.name}
        description={`${envelope.isGoal ? 'Savings goal' : 'Envelope'} in ${set.name}${envelope.isArchived ? ' · Archived' : ''}`}
        actions={
          !envelope.isArchived && (
            <>
              {isGoal && (
                <Button
                  variant="outline"
                  className="text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
                  onClick={() => setFunding(true)}
                >
                  <PlusIcon className="size-4" />
                  Add funds
                </Button>
              )}
              <Button
                onClick={() => openLogTransaction({ envelopeId: envelope.id })}
              >
                <PlusIcon className="size-4" />
                Log transaction
              </Button>
            </>
          )
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Card className="h-full lg:col-span-2">
          <CardContent className="flex h-full flex-col gap-5">
            {isGoal ? (
              <GoalHeadline goal={month} />
            ) : (
              <EnvelopeHeadline month={month} />
            )}
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                Spent each month, last {HISTORY_MONTHS} months
              </p>
              {transactionsPending ? (
                <Skeleton className="h-56 w-full" />
              ) : (
                <EnvelopeSpendingChart
                  envelopeId={envelope.id}
                  transactions={transactions}
                  months={HISTORY_MONTHS}
                />
              )}
            </div>
          </CardContent>
        </Card>
        <MonthPanel envelope={envelope} month={month} />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium">
              {isGoal ? 'Goal details' : 'Envelope details'}
            </CardTitle>
            <CardDescription>
              {isGoal
                ? 'The target, deadline and what goes in each month.'
                : 'The default fill is budgeted here each month when you fill from defaults.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isGoal ? (
              <GoalForm
                key={[
                  month.name,
                  month.goalAmountMinor,
                  month.goalDeadline,
                  month.initialAmountMinor,
                ].join('|')}
                goal={month}
              />
            ) : (
              <EnvelopeDetailsForm envelope={envelope} />
            )}
          </CardContent>
        </Card>

        <EnvelopeActivity
          envelopeId={envelope.id}
          noun={isGoal ? 'goal' : 'envelope'}
          transactions={transactions}
          pending={transactionsPending}
        />
      </div>

      <EnvelopeDangerZone
        envelope={envelope}
        month={month}
        section={section}
        transactions={transactions}
        transactionsPending={transactionsPending}
      />

      {isGoal && (
        <AddFundsDialog
          goal={funding ? month : null}
          onClose={() => setFunding(false)}
        />
      )}
    </div>
  );
}

/** The latest transactions from or into the envelope. */
function EnvelopeActivity({
  envelopeId,
  noun,
  transactions,
  pending,
}: {
  envelopeId: string;
  noun: 'goal' | 'envelope';
  transactions: ServerTransaction[];
  pending: boolean;
}) {
  return (
    <Card>
      <OverviewCardHeader
        title="Activity"
        description={`Spending, income and moves for this ${noun}`}
        href={`/app/transactions?envelope=${envelopeId}`}
        linkLabel="View all"
      />
      <CardContent>
        {pending ? (
          <ListSkeleton rows={6} icon />
        ) : transactions.length > 0 ? (
          <ul className="divide-y divide-border/60">
            {transactions.slice(0, ACTIVITY_ROWS).map((transaction) => (
              <TransactionRow key={transaction.id} transaction={transaction} />
            ))}
          </ul>
        ) : (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No transactions in this {noun} yet.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/** What is left this month and how much of the money is used. */
function EnvelopeHeadline({ month }: { month: EnvelopeWithData | undefined }) {
  if (!month) {
    return (
      <p className="text-sm text-muted-foreground text-pretty">
        Archived envelopes are not in this month&apos;s budget. Restore it to
        budget into it again.
      </p>
    );
  }

  const usage = envelopeUsage(month);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        <div>
          <p className="text-xs text-muted-foreground">Left this month</p>
          <p
            className={cn(
              'text-3xl font-semibold tabular-nums tracking-tight sm:text-4xl',
              usage.over && 'text-destructive',
            )}
          >
            {formatCurrency(month.availableMinor)}
          </p>
        </div>
        <Badge
          className={cn(
            'h-6 shrink-0 rounded-full',
            usage.over
              ? 'bg-destructive/10 text-destructive'
              : 'bg-primary/10 text-accent-foreground',
          )}
        >
          {usage.over
            ? `Over by ${formatCurrency(-month.availableMinor)}`
            : `${formatPercent(usage.percent)} used`}
        </Badge>
      </div>
      <div className="space-y-2">
        <Progress
          value={usage.percent}
          aria-label={`${formatPercent(usage.percent)} of this month's money used`}
          className={cn(
            '[&_[data-slot=progress-track]]:h-1.5',
            usage.over && '[&_[data-slot=progress-indicator]]:bg-destructive',
          )}
        />
        <p className="flex justify-between gap-2 text-xs text-muted-foreground tabular-nums">
          <span>{formatCurrency(usage.usedMinor)} used</span>
          <span>of {formatCurrency(usage.fundedMinor)}</span>
        </p>
      </div>
    </>
  );
}

/** Saved against the target, what is left to save, the deadline and forecast. */
function GoalHeadline({ goal }: { goal: EnvelopeWithData }) {
  const progress = goalProgress(goal);
  const overdue = progress.status === 'overdue';

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
        <div>
          <p className="text-xs text-muted-foreground">Saved</p>
          <p className="tabular-nums">
            <span className="text-3xl font-semibold tracking-tight sm:text-4xl">
              {formatCurrency(progress.savedMinor)}
            </span>
            <span className="ml-1.5 text-sm text-muted-foreground">
              of {formatCurrency(progress.targetMinor)}
            </span>
          </p>
        </div>
        <Badge className="h-6 shrink-0 rounded-full bg-primary/10 text-accent-foreground">
          {formatPercent(progress.percent)} saved
        </Badge>
      </div>
      <Progress
        value={progress.percent}
        aria-label={`${goal.name} progress`}
        className="[&_[data-slot=progress-track]]:h-1.5"
      />
      <dl className="grid grid-cols-2 border-y border-border/60 py-3 text-sm">
        <div className="space-y-0.5">
          <dt className="text-xs text-muted-foreground">Still to go</dt>
          <dd className="font-medium tabular-nums">
            {formatCurrency(progress.remainingMinor)}
          </dd>
        </div>
        <div className="space-y-0.5 border-l border-border/60 pl-4">
          <dt className="text-xs text-muted-foreground">
            {overdue ? 'Was due' : 'Due'}
          </dt>
          <dd
            className={cn(
              'font-medium tabular-nums',
              overdue && 'text-destructive',
              !goal.goalDeadline && 'font-normal text-muted-foreground',
            )}
          >
            {goal.goalDeadline
              ? formatTransactionDate(goal.goalDeadline, true)
              : 'No date'}
          </dd>
        </div>
      </dl>
      <p
        className={cn(
          'flex gap-2 text-sm text-pretty text-muted-foreground',
          progress.forecast?.warning && 'text-foreground',
        )}
      >
        <CalendarIcon
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        {progress.status === 'reached'
          ? 'Target reached. Spend it or raise the target.'
          : (progress.forecast?.message ?? 'Set a target to track this goal.')}
      </p>
    </>
  );
}

/** Where this month's money came from and went, and the default fill. */
function MonthPanel({
  envelope,
  month,
}: {
  envelope: Envelope;
  month: EnvelopeWithData | undefined;
}) {
  const rows = month
    ? [
        { label: 'Carried over', minor: month.rolloverMinor, always: true },
        { label: 'Budgeted', minor: month.allocatedMinor, always: true },
        { label: 'Income', minor: month.incomeMinor, always: false },
        {
          label: 'Moved in',
          minor: month.receivedTransferMinor,
          always: false,
        },
        {
          label: 'Spent',
          minor: -(month.spentMinor - month.transferredOutMinor),
          always: true,
        },
        {
          label: 'Moved out',
          minor: -month.transferredOutMinor,
          always: false,
        },
      ].filter((row) => row.always || row.minor !== 0)
    : [];

  return (
    <Card className="h-full">
      <CardContent className="flex h-full flex-col gap-5">
        <p className="text-sm font-medium">This month</p>

        {month ? (
          <dl className="space-y-3 text-sm">
            {rows.map((row) => (
              <div
                key={row.label}
                className="flex items-baseline justify-between gap-3"
              >
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd className="tabular-nums">
                  {row.minor < 0 ? '−' : ''}
                  {formatCurrency(Math.abs(row.minor))}
                </dd>
              </div>
            ))}
            <div className="flex items-baseline justify-between gap-3 border-t border-border/60 pt-3">
              <dt className="font-medium">Left</dt>
              <dd
                className={cn(
                  'font-medium tabular-nums',
                  month.availableMinor < 0 && 'text-destructive',
                )}
              >
                {formatCurrency(month.availableMinor)}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-muted-foreground">
            Not in this month&apos;s budget.
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-border/60 pt-4 text-sm">
          <span className="text-muted-foreground">
            Default fill{' '}
            <span className="font-medium text-foreground tabular-nums">
              {formatCurrency(envelope.initialAmountMinor)}
            </span>
          </span>
          <Link
            href="/app/budget"
            className="shrink-0 rounded-sm font-medium text-accent-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
          >
            Open budget
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

/** Name, set and default fill of a plain envelope, saved in place. */
function EnvelopeDetailsForm({ envelope }: { envelope: Envelope }) {
  const setsQuery = useServerEnvelopeSets();
  const updateEnvelope = useUpdateEnvelope();

  return (
    <EnvelopeForm
      key={[
        envelope.name,
        envelope.envelopeSetId,
        envelope.initialAmountMinor,
      ].join('|')}
      initialName={envelope.name}
      initialSetId={envelope.envelopeSetId}
      initialAmount={fromMinor(envelope.initialAmountMinor)}
      sets={setsQuery.data ?? []}
      isPending={updateEnvelope.isPending}
      onSubmit={(input) =>
        updateEnvelope.mutate(
          { envelopeId: envelope.id, ...input },
          {
            onSuccess: () => toast.add({ title: 'Envelope updated' }),
            onError: (error) =>
              toast.add({
                title: 'Could not update the envelope',
                description: errorMessage(error),
              }),
          },
        )
      }
    />
  );
}

/**
 * Archive or restore the envelope, and delete it. Deleting one with
 * transactions deletes those too, after three confirmations, then returns to
 * the list the page belongs to.
 */
function EnvelopeDangerZone({
  envelope,
  month,
  section,
  transactions,
  transactionsPending,
}: {
  envelope: Envelope;
  month: EnvelopeWithData | undefined;
  section: Section;
  transactions: ServerTransaction[];
  transactionsPending: boolean;
}) {
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const updateEnvelope = useUpdateEnvelope();
  const deleteEnvelope = useDeleteEnvelope();
  const router = useRouter();
  const balance = month?.availableMinor ?? 0;
  const noun = envelope.isGoal ? 'goal' : 'envelope';
  const count = transactions.length;
  const keepsHistory =
    'Past months keep its history, and you can restore it any time.';

  function setArchived(isArchived: boolean) {
    updateEnvelope.mutate(
      { envelopeId: envelope.id, isArchived },
      {
        onSuccess: () => {
          setArchiveOpen(false);
          toast.add({
            title: `${envelope.name} ${isArchived ? 'archived' : 'restored'}`,
          });
        },
        onError: (error) =>
          toast.add({
            title: `Could not update the ${noun}`,
            description: errorMessage(error),
          }),
      },
    );
  }

  return (
    <DangerZone>
      {envelope.isArchived ? (
        <DangerZoneRow
          title={`Restore this ${noun}`}
          description="It comes back to your pickers and the monthly fill."
          actionLabel="Restore"
          disabled={updateEnvelope.isPending}
          onAction={() => setArchived(false)}
        />
      ) : (
        <DangerZoneRow
          title={`Archive this ${noun}`}
          description="It leaves your pickers and the monthly fill. Its history stays."
          actionLabel="Archive"
          disabled={updateEnvelope.isPending}
          onAction={() => setArchiveOpen(true)}
        />
      )}
      <DangerZoneRow
        title={`Delete this ${noun}`}
        description={
          count > 0
            ? `Its ${transactionCount(count)} and budgeted money are deleted with it. There is no going back.`
            : `Its budgeted money is deleted with it. There is no going back.`
        }
        actionLabel={`Delete ${noun}`}
        disabled={transactionsPending}
        onAction={() => setDeleteOpen(true)}
      />

      <ConfirmDialog
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        title={`Archive ${envelope.name}?`}
        description={
          balance === 0
            ? `It leaves your pickers and the monthly fill. ${keepsHistory}`
            : `It still has ${formatCurrency(balance)}. Move that money to another envelope on the Transfers page first, or it stays listed on the Budget page under this envelope. ${keepsHistory}`
        }
        confirmLabel="Archive"
        isPending={updateEnvelope.isPending}
        onConfirm={() => setArchived(true)}
      />
      <DeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        noun={noun}
        name={envelope.name}
        icon={envelope.isGoal ? <TargetIcon /> : <MailIcon />}
        stats={`${formatCurrency(balance)} left · ${transactionCount(count)}`}
        transactionCount={count}
        effects={envelopeDeleteEffects(
          envelope.name,
          envelope.id,
          transactions,
        )}
        isPending={deleteEnvelope.isPending}
        onConfirm={(withTransactions) =>
          deleteEnvelope.mutate(
            { envelopeId: envelope.id, withTransactions },
            {
              onSuccess: () => {
                toast.add({ title: `${envelope.name} deleted` });
                router.push(`/${section}`);
              },
              onError: (error) =>
                toast.add({
                  title: `Could not delete the ${noun}`,
                  description: errorMessage(error),
                }),
            },
          )
        }
      />
    </DangerZone>
  );
}

/** Loading state shaped like an envelope's page. */
function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <div className="space-y-2">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-64" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="space-y-5">
            <div className="flex items-end justify-between">
              <div className="space-y-1.5">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-10 w-48" />
              </div>
              <Skeleton className="h-6 w-28 rounded-full" />
            </div>
            <Skeleton className="h-1.5 w-full rounded-full" />
            <Skeleton className="h-56 w-full" />
          </CardContent>
        </Card>
        <Skeleton className="h-80 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    </div>
  );
}
