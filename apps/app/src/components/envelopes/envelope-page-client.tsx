'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@budgetcap/ui/components/dialog';
import { Input } from '@budgetcap/ui/components/input';
import { Label } from '@budgetcap/ui/components/label';
import { NumberInput } from '@budgetcap/ui/components/number-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@budgetcap/ui/components/select';
import { toast } from '@budgetcap/ui/components/toast';
import { MailIcon, PlusIcon } from '@budgetcap/ui/icons';
import { useState } from 'react';
import { DeleteDialog } from '@/components/danger-zone';
import { EmptyState } from '@/components/empty-state';
import {
  EnvelopeSetCard,
  EnvelopeSetCardSkeleton,
} from '@/components/envelopes/envelope-set-card';
import { EnvelopesSummary } from '@/components/envelopes/envelopes-summary';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
import { SummaryCardSkeleton } from '@/components/summary-card';
import {
  useCreateEnvelope,
  useCreateEnvelopeSet,
  useDeleteEnvelopeSet,
  useUpdateEnvelopeSet,
} from '@/hooks/use-budget';
import {
  type EnvelopeSetWithEnvelopes,
  useServerBudgetSummary,
  useServerEnvelopeSets,
} from '@/hooks/use-server-budget';
import { useServerTransactions } from '@/hooks/use-server-transactions';
import { currencySymbol, toMinor } from '@/lib/currency';
import { setDeleteEffects, transactionCount } from '@/lib/delete-effects';
import { errorMessage } from '@/lib/errors';

export function EnvelopePageClient() {
  const setsQuery = useServerEnvelopeSets();
  const now = new Date();
  const summaryQuery = useServerBudgetSummary(
    now.getMonth() + 1,
    now.getFullYear(),
  );
  const [selectedSetId, setSelectedSetId] = useState<string | null>(null);
  const createSet = useCreateEnvelopeSet();
  const updateSet = useUpdateEnvelopeSet();
  const createEnvelope = useCreateEnvelope();

  const [setFormOpen, setSetFormOpen] = useState(false);
  const [editingSet, setEditingSet] = useState<EnvelopeSetWithEnvelopes | null>(
    null,
  );
  const [deletingSet, setDeletingSet] =
    useState<EnvelopeSetWithEnvelopes | null>(null);
  // Set the new envelope goes into while the add dialog is open.
  const [newEnvelopeSetId, setNewEnvelopeSetId] = useState<string | null>(null);

  const sets = setsQuery.data ?? [];
  // A set picked in the summary legend; ignored once it is gone.
  const selectedSet = sets.find((set) => set.id === selectedSetId);

  function openCreateSet() {
    setEditingSet(null);
    setSetFormOpen(true);
  }

  function openEditSet(set: EnvelopeSetWithEnvelopes) {
    setEditingSet(set);
    setSetFormOpen(true);
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Envelopes"
        description="The categories your household budgets into."
        actions={
          <>
            <Button
              variant="outline"
              className="text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
              onClick={openCreateSet}
            >
              <PlusIcon className="size-4" />
              New set
            </Button>
            <Button
              onClick={() => setNewEnvelopeSetId(sets[0]?.id ?? '')}
              disabled={sets.length === 0}
            >
              <PlusIcon className="size-4" />
              New envelope
            </Button>
          </>
        }
      />

      {setsQuery.isError ? (
        <ErrorState
          message="Envelopes could not be loaded."
          onRetry={() => setsQuery.refetch()}
        />
      ) : setsQuery.isPending ? (
        <div className="grid gap-4">
          <SummaryCardSkeleton stats={3} legend={2} />
          <EnvelopeSetCardSkeleton rows={4} />
          <EnvelopeSetCardSkeleton rows={2} />
        </div>
      ) : sets.length === 0 ? (
        <EmptyState
          variant="budgets"
          title="No envelope sets yet"
          description="A set groups related envelopes, such as monthly bills or savings goals."
          actionLabel="Create envelope set"
          onAction={openCreateSet}
        />
      ) : (
        <>
          <EnvelopesSummary
            sets={sets}
            incomeMinor={summaryQuery.data?.totalIncomeMinor}
            selectedSetId={selectedSet?.id ?? null}
            onSelectSet={(id) =>
              setSelectedSetId((current) => (current === id ? null : id))
            }
            onClearSet={() => setSelectedSetId(null)}
          />
          <div className="grid gap-4">
            {(selectedSet ? [selectedSet] : sets).map((set) => (
              <EnvelopeSetCard
                key={set.id}
                set={set}
                onAddEnvelope={() => setNewEnvelopeSetId(set.id)}
                onEditSet={() => openEditSet(set)}
                onDeleteSet={() => setDeletingSet(set)}
              />
            ))}
          </div>
        </>
      )}

      <SetFormDialog
        open={setFormOpen}
        onOpenChange={setSetFormOpen}
        set={editingSet}
        isPending={editingSet ? updateSet.isPending : createSet.isPending}
        onSubmit={(name) => {
          if (editingSet) {
            updateSet.mutate(
              { envelopeSetId: editingSet.id, name },
              {
                onSuccess: () => {
                  toast.add({ title: 'Envelope set updated' });
                  setSetFormOpen(false);
                  setEditingSet(null);
                },
                onError: (error) =>
                  toast.add({
                    title: 'Could not update the set',
                    description:
                      error instanceof Error
                        ? error.message
                        : 'Please try again.',
                  }),
              },
            );
            return;
          }

          createSet.mutate(
            { name },
            {
              onSuccess: () => {
                toast.add({ title: 'Envelope set created' });
                setSetFormOpen(false);
              },
              onError: (error) =>
                toast.add({
                  title: 'Could not create the set',
                  description:
                    error instanceof Error
                      ? error.message
                      : 'Please try again.',
                }),
            },
          );
        }}
      />

      <NewEnvelopeDialog
        envelopeSetId={newEnvelopeSetId}
        sets={sets}
        onClose={() => setNewEnvelopeSetId(null)}
        isPending={createEnvelope.isPending}
        onSubmit={(input) =>
          createEnvelope.mutate(input, {
            onSuccess: () => {
              toast.add({ title: 'Envelope created' });
              setNewEnvelopeSetId(null);
            },
            onError: (error) =>
              toast.add({
                title: 'Could not create the envelope',
                description: errorMessage(error),
              }),
          })
        }
      />

      {deletingSet && (
        <DeleteSetDialog
          set={deletingSet}
          onClose={() => setDeletingSet(null)}
        />
      )}
    </div>
  );
}

/**
 * Deletes an envelope set. With no transactions in its envelopes it is a
 * single confirm; otherwise it takes the three Danger zone steps.
 */
function DeleteSetDialog({
  set,
  onClose,
}: {
  set: EnvelopeSetWithEnvelopes;
  onClose: () => void;
}) {
  const transactionsQuery = useServerTransactions();
  const deleteSet = useDeleteEnvelopeSet();

  const envelopeIds = new Set(set.envelopes.map((envelope) => envelope.id));
  const transactions = (transactionsQuery.data ?? []).filter(
    (t) =>
      (t.envelopeId !== null && envelopeIds.has(t.envelopeId)) ||
      (t.toEnvelopeId !== null && envelopeIds.has(t.toEnvelopeId)),
  );
  const envelopes = `${envelopeIds.size} ${envelopeIds.size === 1 ? 'envelope' : 'envelopes'}`;

  return (
    <DeleteDialog
      // Opens once the transactions are in, so it picks the right flow.
      open={!transactionsQuery.isPending}
      onOpenChange={(open) => !open && onClose()}
      noun="envelope set"
      name={set.name}
      icon={<MailIcon />}
      stats={`${envelopes} · ${transactionCount(transactions.length)}`}
      transactionCount={transactions.length}
      effects={setDeleteEffects(set.name, envelopeIds, transactions)}
      isPending={deleteSet.isPending}
      onConfirm={(withTransactions) =>
        deleteSet.mutate(
          { envelopeSetId: set.id, withTransactions },
          {
            onSuccess: () => {
              toast.add({ title: `${set.name} deleted` });
              onClose();
            },
            onError: (error) =>
              toast.add({
                title: 'Could not delete the set',
                description: errorMessage(error),
              }),
          },
        )
      }
    />
  );
}

function SetFormDialog({
  open,
  onOpenChange,
  set,
  isPending,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  set: EnvelopeSetWithEnvelopes | null;
  isPending: boolean;
  onSubmit: (name: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {set ? 'Edit envelope set' : 'New envelope set'}
          </DialogTitle>
          <DialogDescription>
            Sets group related envelopes, such as monthly bills or savings
            goals.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <SetForm
            key={set?.id ?? 'new'}
            initialName={set?.name ?? ''}
            isPending={isPending}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function SetForm({
  initialName,
  isPending,
  onSubmit,
  onCancel,
}: {
  initialName: string;
  isPending: boolean;
  onSubmit: (name: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initialName);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        onSubmit(name.trim());
      }}
      className="space-y-4"
    >
      <div className="grid gap-2">
        <Label htmlFor="set-name">Set name</Label>
        <Input
          id="set-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Monthly budget…"
          autoComplete="off"
          required
        />
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={!name.trim() || isPending}>
          {isPending ? 'Saving…' : 'Save'}
        </Button>
      </DialogFooter>
    </form>
  );
}

function NewEnvelopeDialog({
  envelopeSetId,
  sets,
  onClose,
  isPending,
  onSubmit,
}: {
  /** Set picked for the new envelope; the dialog is open while set. */
  envelopeSetId: string | null;
  sets: EnvelopeSetWithEnvelopes[];
  onClose: () => void;
  isPending: boolean;
  onSubmit: (input: EnvelopeInput) => void;
}) {
  return (
    <Dialog
      open={envelopeSetId !== null}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New envelope</DialogTitle>
          <DialogDescription>
            Envelopes hold the money allocated to one category.
          </DialogDescription>
        </DialogHeader>
        {envelopeSetId !== null && (
          <EnvelopeForm
            initialName=""
            initialSetId={envelopeSetId}
            initialAmount="0"
            sets={sets}
            isPending={isPending}
            onCancel={onClose}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Fields saved for an envelope by {@link EnvelopeForm}. */
export interface EnvelopeInput {
  name: string;
  envelopeSetId: string;
  initialAmountMinor: number;
}

/**
 * An envelope's name, set and default fill. In a dialog it has Cancel and
 * Save; without `onCancel` it shows only Save, for a page that keeps it open.
 */
export function EnvelopeForm({
  initialName,
  initialSetId,
  initialAmount,
  sets,
  isPending,
  onSubmit,
  onCancel,
}: {
  initialName: string;
  initialSetId: string;
  initialAmount: string;
  sets: EnvelopeSetWithEnvelopes[];
  isPending: boolean;
  onSubmit: (input: EnvelopeInput) => void;
  onCancel?: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [setId, setSetId] = useState(initialSetId);
  const [amount, setAmount] = useState(initialAmount);
  const amountMinor = toMinor(amount);
  const valid =
    name.trim() !== '' &&
    setId !== '' &&
    !Number.isNaN(amountMinor) &&
    amountMinor >= 0;

  const submit = (
    <Button type="submit" disabled={!valid || isPending}>
      {isPending ? 'Saving…' : 'Save'}
    </Button>
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onSubmit({
          name: name.trim(),
          envelopeSetId: setId,
          initialAmountMinor: amountMinor,
        });
      }}
      className="space-y-4"
    >
      <div className="grid gap-2">
        <Label htmlFor="envelope-name">Name</Label>
        <Input
          id="envelope-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Groceries…"
          autoComplete="off"
          required
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="envelope-set">Envelope set</Label>
        <Select
          value={setId}
          onValueChange={(value) => setSetId(value ?? '')}
          items={sets.map((set) => ({ value: set.id, label: set.name }))}
        >
          <SelectTrigger id="envelope-set" className="w-full">
            <SelectValue placeholder="Choose a set" />
          </SelectTrigger>
          <SelectContent>
            {sets.map((set) => (
              <SelectItem key={set.id} value={set.id}>
                {set.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="envelope-amount">
          Default fill amount ({currencySymbol()})
        </Label>
        <NumberInput
          id="envelope-amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
      </div>

      {onCancel ? (
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          {submit}
        </DialogFooter>
      ) : (
        <div className="flex justify-end">{submit}</div>
      )}
    </form>
  );
}
