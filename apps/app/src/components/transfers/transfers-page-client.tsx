'use client';

import { Button } from '@budgetcap/ui/components/button';
import { Card, CardContent } from '@budgetcap/ui/components/card';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@budgetcap/ui/components/tabs';
import { ChevronRightIcon } from '@budgetcap/ui/icons';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { ListSkeleton } from '@/components/list-skeleton';
import { PageHeader } from '@/components/page-header';
import { useServerAccounts } from '@/hooks/use-server-accounts';
import { useServerBudget } from '@/hooks/use-server-budget';
import { envelopeUsage } from '@/lib/budget';
import { replaceQuery } from '@/lib/url';
import { BalanceList } from './balance-list';
import { type EnvelopePick, LogTransactionForm } from './log-transaction-form';
import {
  type MoveKind,
  MoveMoneyForm,
  type MoveSelection,
  type MoveTarget,
  pickTarget,
} from './move-money-form';
import { RecentMoves } from './recent-moves';

const tabs = ['envelopes', 'accounts', 'log'] as const;
type Tab = (typeof tabs)[number];

const emptySelection: MoveSelection = { from: '', to: '' };

/**
 * Move money between envelopes or accounts, or log an expense or income.
 * Opens on envelope moves; the open tab is kept in `?tab=` so each one can be
 * linked to.
 */
export function TransfersPageClient() {
  const searchParams = useSearchParams();
  const accountsQuery = useServerAccounts();
  const budgetQuery = useServerBudget();
  const [envelopePick, setEnvelopePick] = useState<EnvelopePick | null>(null);
  const [selections, setSelections] = useState<Record<MoveKind, MoveSelection>>(
    { envelope: emptySelection, account: emptySelection },
  );

  const rawTab = searchParams.get('tab');
  const tab: Tab = tabs.includes(rawTab as Tab) ? (rawTab as Tab) : 'envelopes';

  function changeTab(next: Tab) {
    const params = new URLSearchParams(searchParams.toString());
    if (next === 'envelopes') params.delete('tab');
    else params.set('tab', next);
    replaceQuery(params);
  }

  const envelopes = useMemo(
    () =>
      (budgetQuery.data ?? [])
        .flatMap((set) => set.envelopes)
        .filter((envelope) => !envelope.isArchived),
    [budgetQuery.data],
  );
  // Inactive accounts are not offered for new moves or transactions.
  const accounts = (accountsQuery.data ?? []).filter(
    (account) => account.isActive,
  );

  const accountTargets: MoveTarget[] = accounts.map((account) => ({
    id: account.id,
    name: account.name,
    balanceMinor: account.balanceMinor,
  }));
  // Envelopes as move targets, with how much of each is used for the list.
  const envelopeItems = envelopes.map((envelope) => ({
    id: envelope.id,
    name: envelope.name,
    balanceMinor: envelope.availableMinor,
    usedPercent: envelopeUsage(envelope).percent,
  }));

  function setSelection(kind: MoveKind, selection: MoveSelection) {
    setSelections((current) => ({ ...current, [kind]: selection }));
  }
  function pick(kind: MoveKind, id: string) {
    setSelections((current) => ({
      ...current,
      [kind]: pickTarget(current[kind], id),
    }));
  }
  const selectedIds = (kind: MoveKind) =>
    [selections[kind].from, selections[kind].to].filter(Boolean);

  const isPending = accountsQuery.isPending || budgetQuery.isPending;
  const isError = accountsQuery.isError || budgetQuery.isError;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Transfers"
        description="Move money between envelopes and accounts, or log spending and income."
        actions={
          <Button
            variant="ghost"
            className="text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
            nativeButton={false}
            render={<Link href="/app/transactions" />}
          >
            All transactions
            <ChevronRightIcon className="size-4" />
          </Button>
        }
      />

      {isError ? (
        <ErrorState
          message="Transfers could not be loaded."
          onRetry={() => {
            accountsQuery.refetch();
            budgetQuery.refetch();
          }}
        />
      ) : isPending ? (
        <TransfersSkeleton />
      ) : (
        <Tabs
          value={tab}
          onValueChange={(value) => changeTab(value as Tab)}
          className="gap-6"
        >
          <TabsList className="grid w-full grid-cols-3 sm:flex sm:w-fit">
            <TabsTrigger value="envelopes" className="px-3">
              Envelopes
            </TabsTrigger>
            <TabsTrigger value="accounts" className="px-3">
              Accounts
            </TabsTrigger>
            <TabsTrigger value="log" className="px-3">
              <span className="sm:hidden">Log</span>
              <span className="hidden sm:inline">Log transaction</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="log">
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
              <LogTransactionForm
                accounts={accounts}
                envelopes={envelopes}
                envelopePick={envelopePick}
              />
              <BalanceList
                title="Envelope balances"
                description="Available this month. Pick one to log against it."
                items={envelopeItems}
                onPick={(id) =>
                  setEnvelopePick((current) => ({
                    id,
                    nonce: (current?.nonce ?? 0) + 1,
                  }))
                }
              />
            </div>
          </TabsContent>

          <TabsContent value="envelopes">
            {envelopes.length < 2 ? (
              <EmptyState
                variant="budgets"
                title="Two envelopes are needed"
                description="Create at least two envelopes before moving money between them."
              />
            ) : (
              <MoveLayout
                kind="envelope"
                form={
                  <MoveMoneyForm
                    kind="envelope"
                    targets={envelopeItems}
                    selection={selections.envelope}
                    onSelectionChange={(next) => setSelection('envelope', next)}
                  />
                }
                list={
                  <BalanceList
                    title="Envelope balances"
                    description="Pick one to move from, then one to move to."
                    items={envelopeItems}
                    selectedIds={selectedIds('envelope')}
                    onPick={(id) => pick('envelope', id)}
                  />
                }
              />
            )}
          </TabsContent>

          <TabsContent value="accounts">
            {accounts.length < 2 ? (
              <EmptyState
                variant="accounts"
                title="Two accounts are needed"
                description="Add at least two accounts before moving money between them."
              />
            ) : (
              <MoveLayout
                kind="account"
                form={
                  <MoveMoneyForm
                    kind="account"
                    targets={accountTargets}
                    selection={selections.account}
                    onSelectionChange={(next) => setSelection('account', next)}
                  />
                }
                list={
                  <BalanceList
                    title="Account balances"
                    description="Pick one to move from, then one to move to."
                    items={accountTargets}
                    selectedIds={selectedIds('account')}
                    onPick={(id) => pick('account', id)}
                  />
                }
              />
            )}
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

/** Move form with recent moves under it and the balance list beside it. */
function MoveLayout({
  kind,
  form,
  list,
}: {
  kind: MoveKind;
  form: React.ReactNode;
  list: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
      <div className="grid gap-6 lg:col-span-2">
        {form}
        <RecentMoves kind={kind} />
      </div>
      <div className="lg:sticky lg:top-20">{list}</div>
    </div>
  );
}

const fieldSkeletons = [
  'amount',
  'payee',
  'account',
  'envelope',
  'date',
  'notes',
];

/** Loading state shaped like the tabs, the log form and the balance list. */
function TransfersSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden="true">
      <Skeleton className="h-9 w-full rounded-lg sm:w-72" />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-full max-w-56" />
              </div>
              <Skeleton className="h-8 w-32 shrink-0 rounded-lg sm:w-40" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {fieldSkeletons.map((key) => (
                <div key={key} className="space-y-2">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-9 w-full" />
                </div>
              ))}
            </div>
            <Skeleton className="ml-auto h-8 w-36" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </div>
              <Skeleton className="h-4 w-20" />
            </div>
            <ListSkeleton rows={8} detail={false} bar divided={false} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
