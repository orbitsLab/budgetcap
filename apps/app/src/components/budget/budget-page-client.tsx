'use client';

import { Badge } from '@budgetcap/ui/components/badge';
import { Button } from '@budgetcap/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@budgetcap/ui/components/dialog';
import { Label } from '@budgetcap/ui/components/label';
import { NumberInput } from '@budgetcap/ui/components/number-input';
import { Progress } from '@budgetcap/ui/components/progress';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { toast } from '@budgetcap/ui/components/toast';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CoinsIcon,
  TargetIcon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { useActiveHouseholdId } from '@/hooks/use-active-household';
import type { EnvelopeWithData } from '@/hooks/use-budget';
import { useFillAllAllocations, useUpdateAllocation } from '@/hooks/use-budget';
import {
  useServerBudget,
  useServerBudgetSummary,
} from '@/hooks/use-server-budget';
import { formatCurrency } from '@/lib/currency';

type BudgetEnvelope = EnvelopeWithData & { setId: string; setName: string };

export function BudgetPageClient() {
  const router = useRouter();
  const householdId = useActiveHouseholdId();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [adjusting, setAdjusting] = useState<BudgetEnvelope | null>(null);
  const [fillOpen, setFillOpen] = useState(false);

  const budgetQuery = useServerBudget(month, year);
  const summaryQuery = useServerBudgetSummary(month, year);
  const updateAllocation = useUpdateAllocation();
  const fillAll = useFillAllAllocations();

  const sets = useMemo(() => budgetQuery.data ?? [], [budgetQuery.data]);
  const envelopes = useMemo(
    () =>
      sets.flatMap((set) =>
        set.envelopes.map((envelope) => ({
          ...envelope,
          setId: set.id,
          setName: set.name,
        })),
      ),
    [sets],
  );

  const summary = summaryQuery.data;
  const summaryItems = [
    { label: 'To budget', value: summary?.toBudgetPaise ?? 0 },
    { label: 'Income', value: summary?.totalIncomePaise ?? 0 },
    { label: 'Allocated', value: summary?.totalAllocatedPaise ?? 0 },
    { label: 'Available', value: summary?.availablePaise ?? 0 },
  ];

  function moveMonth(offset: number) {
    const date = new Date(year, month - 1 + offset, 1);
    setMonth(date.getMonth() + 1);
    setYear(date.getFullYear());
  }

  const monthLabel = new Date(year, month - 1, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Budget"
        description="Allocate income into envelopes and track what is left."
        actions={
          <>
            <Button variant="outline" onClick={() => moveMonth(-1)}>
              <ChevronLeftIcon className="size-4" />
              Previous
            </Button>
            <Button variant="outline" onClick={() => moveMonth(1)}>
              Next
              <ChevronRightIcon className="size-4" />
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">{monthLabel}</p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            className="text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
            onClick={() => setFillOpen(true)}
            disabled={envelopes.length === 0 || !householdId}
          >
            <CoinsIcon className="size-4" />
            Fill from defaults
          </Button>
        </div>
      </div>

      {budgetQuery.isError ? (
        <ErrorState
          message="The budget could not be loaded."
          onRetry={() => budgetQuery.refetch()}
        />
      ) : budgetQuery.isPending ? (
        <Skeleton className="h-72 w-full rounded-xl" />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {summaryItems.map((item) => (
              <Card
                key={item.label}
                className="bg-linear-to-t from-primary/5 to-card"
              >
                <CardContent className="py-4">
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                  <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight">
                    {formatCurrency(item.value)}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          {sets.length === 0 ? (
            <EmptyState
              variant="budgets"
              title="No envelopes to budget yet"
              description="Create an envelope set and add envelopes before allocating money."
              actionLabel="Manage envelopes"
              onAction={() => router.push('/envelopes')}
            />
          ) : (
            <div className="grid gap-4">
              {sets.map((set) => {
                const allocated = set.envelopes.reduce(
                  (sum, envelope) => sum + envelope.allocatedPaise,
                  0,
                );
                const spent = set.envelopes.reduce(
                  (sum, envelope) => sum + envelope.spentPaise,
                  0,
                );
                const available = set.envelopes.reduce(
                  (sum, envelope) => sum + envelope.availablePaise,
                  0,
                );

                return (
                  <Card key={set.id}>
                    <CardHeader>
                      <CardTitle className="text-base font-medium">
                        {set.name}
                      </CardTitle>
                      <CardDescription className="flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                        <span>Allocated {formatCurrency(allocated)}</span>
                        <span>Spent {formatCurrency(spent)}</span>
                        <span>Available {formatCurrency(available)}</span>
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      {set.envelopes.length === 0 ? (
                        <p className="py-4 text-sm text-muted-foreground">
                          This set has no active envelopes.
                        </p>
                      ) : (
                        <ul className="divide-y">
                          {set.envelopes.map((envelope) => {
                            const budgetEnvelope: BudgetEnvelope = {
                              ...envelope,
                              setId: set.id,
                              setName: set.name,
                            };
                            const ratio =
                              envelope.allocatedPaise > 0
                                ? (envelope.spentPaise /
                                    envelope.allocatedPaise) *
                                  100
                                : 0;
                            const over =
                              envelope.spentPaise > envelope.allocatedPaise;

                            return (
                              <li
                                key={envelope.id}
                                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className="truncate text-sm font-medium">
                                      {envelope.name}
                                    </span>
                                    {envelope.isGoal && (
                                      <Badge
                                        variant="secondary"
                                        className="gap-1 bg-primary/10 text-accent-foreground"
                                      >
                                        <TargetIcon className="size-3" />
                                        Goal
                                      </Badge>
                                    )}
                                    <span className="ml-auto text-xs tabular-nums text-muted-foreground sm:hidden">
                                      {formatCurrency(envelope.availablePaise)}{' '}
                                      left
                                    </span>
                                  </div>
                                  <div className="mt-2 flex items-center gap-3">
                                    <Progress
                                      value={Math.min(ratio, 100)}
                                      className={cn(
                                        'min-w-0 flex-1',
                                        over &&
                                          '[&_[data-slot=progress-indicator]]:bg-destructive',
                                      )}
                                    />
                                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                                      {formatCurrency(envelope.spentPaise)} of{' '}
                                      {formatCurrency(envelope.allocatedPaise)}
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center justify-between gap-3 sm:ml-6 sm:justify-end">
                                  <span className="text-sm font-medium tabular-nums">
                                    {formatCurrency(envelope.availablePaise)}
                                  </span>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
                                    onClick={() => setAdjusting(budgetEnvelope)}
                                  >
                                    Adjust
                                  </Button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      <AdjustAllocationDialog
        envelope={adjusting}
        month={month}
        year={year}
        isPending={updateAllocation.isPending}
        onClose={() => setAdjusting(null)}
        onSave={(amountInPaise) => {
          if (!adjusting) return;
          updateAllocation.mutate(
            {
              envelopeId: adjusting.id,
              month,
              year,
              amountInPaise,
            },
            {
              onSuccess: () => {
                toast.add({
                  title: 'Allocation updated',
                  description: `${adjusting.name} set to ${formatCurrency(amountInPaise)}.`,
                });
                setAdjusting(null);
              },
              onError: (error) =>
                toast.add({
                  title: 'Could not update the allocation',
                  description:
                    error instanceof Error
                      ? error.message
                      : 'Please try again.',
                }),
            },
          );
        }}
      />

      <FillDialog
        open={fillOpen}
        onOpenChange={setFillOpen}
        isPending={fillAll.isPending}
        onFill={(mode) => {
          if (!householdId || envelopes.length === 0) return;
          fillAll.mutate(
            {
              householdId,
              envelopeIds: envelopes.map((envelope) => envelope.id),
              month,
              year,
              mode,
            },
            {
              onSuccess: () => {
                toast.add({
                  title:
                    mode === 'add'
                      ? 'Defaults added to envelopes'
                      : 'Envelopes set to their defaults',
                });
                setFillOpen(false);
              },
              onError: (error) =>
                toast.add({
                  title: 'Could not fill envelopes',
                  description:
                    error instanceof Error
                      ? error.message
                      : 'Please try again.',
                }),
            },
          );
        }}
      />
    </div>
  );
}

function AdjustAllocationDialog({
  envelope,
  month,
  year,
  isPending,
  onClose,
  onSave,
}: {
  envelope: BudgetEnvelope | null;
  month: number;
  year: number;
  isPending: boolean;
  onClose: () => void;
  onSave: (amountInPaise: number) => void;
}) {
  return (
    <Dialog
      open={envelope !== null}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Adjust {envelope?.name}</DialogTitle>
          <DialogDescription>
            Set the allocation for{' '}
            {new Date(year, month - 1).toLocaleDateString('en-IN', {
              month: 'long',
              year: 'numeric',
            })}
            .
          </DialogDescription>
        </DialogHeader>
        {envelope && (
          <AdjustAllocationForm
            key={`${envelope.id}-${month}-${year}`}
            initialAmount={String(envelope.allocatedPaise / 100)}
            isPending={isPending}
            onCancel={onClose}
            onSave={onSave}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function AdjustAllocationForm({
  initialAmount,
  isPending,
  onCancel,
  onSave,
}: {
  initialAmount: string;
  isPending: boolean;
  onCancel: () => void;
  onSave: (amountInPaise: number) => void;
}) {
  const [amount, setAmount] = useState(initialAmount);
  const parsed = Number.parseFloat(amount);
  const valid = !Number.isNaN(parsed) && parsed >= 0;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onSave(Math.round(parsed * 100));
      }}
      className="space-y-4"
    >
      <div className="grid gap-2">
        <Label htmlFor="allocation-amount">Allocation (₹)</Label>
        <NumberInput
          id="allocation-amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          autoFocus
          required
        />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={!valid || isPending}>
          {isPending ? 'Saving…' : 'Save allocation'}
        </Button>
      </DialogFooter>
    </form>
  );
}

function FillDialog({
  open,
  onOpenChange,
  isPending,
  onFill,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPending: boolean;
  onFill: (mode: 'add' | 'set') => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Fill envelopes from defaults</DialogTitle>
          <DialogDescription>
            Every active envelope in this month uses its default fill amount.
            Add keeps current allocations and adds the default; replace sets the
            allocation to the default.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onFill('set')}
            disabled={isPending}
          >
            Replace
          </Button>
          <Button onClick={() => onFill('add')} disabled={isPending}>
            {isPending ? 'Filling…' : 'Add defaults'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
