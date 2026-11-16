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
import { PlusIcon } from '@budgetcap/ui/icons';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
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
  useDeleteEnvelope,
  useDeleteEnvelopeSet,
  useUpdateEnvelope,
  useUpdateEnvelopeSet,
} from '@/hooks/use-budget';
import {
  type Envelope,
  type EnvelopeSetWithEnvelopes,
  useServerBudgetSummary,
  useServerEnvelopeSets,
} from '@/hooks/use-server-budget';
import { toPaise } from '@/lib/currency';
import { errorMessage } from '@/lib/errors';

type EnvelopeFormState =
  | { mode: 'create'; envelopeSetId: string }
  | { mode: 'edit'; envelope: Envelope };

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
  const deleteSet = useDeleteEnvelopeSet();
  const createEnvelope = useCreateEnvelope();
  const updateEnvelope = useUpdateEnvelope();
  const deleteEnvelope = useDeleteEnvelope();

  const [setFormOpen, setSetFormOpen] = useState(false);
  const [editingSet, setEditingSet] = useState<EnvelopeSetWithEnvelopes | null>(
    null,
  );
  const [deletingSet, setDeletingSet] =
    useState<EnvelopeSetWithEnvelopes | null>(null);
  const [envelopeForm, setEnvelopeForm] = useState<EnvelopeFormState | null>(
    null,
  );
  const [deletingEnvelope, setDeletingEnvelope] = useState<Envelope | null>(
    null,
  );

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

  function handleArchive(envelope: Envelope) {
    updateEnvelope.mutate(
      { envelopeId: envelope.id, isArchived: !envelope.isArchived },
      {
        onSuccess: () =>
          toast.add({
            title: envelope.isArchived
              ? 'Envelope restored'
              : 'Envelope archived',
          }),
        onError: (error) =>
          toast.add({
            title: 'Could not update the envelope',
            description: errorMessage(error),
          }),
      },
    );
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
              onClick={() =>
                setEnvelopeForm({
                  mode: 'create',
                  envelopeSetId: sets[0]?.id ?? '',
                })
              }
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
          description="A set groups related envelopes, usually around one account or budget style."
          actionLabel="Create envelope set"
          onAction={openCreateSet}
        />
      ) : (
        <>
          <EnvelopesSummary
            sets={sets}
            incomePaise={summaryQuery.data?.totalIncomePaise}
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
                onAddEnvelope={() =>
                  setEnvelopeForm({ mode: 'create', envelopeSetId: set.id })
                }
                onEditSet={() => openEditSet(set)}
                onDeleteSet={() => setDeletingSet(set)}
                onEdit={(envelope) =>
                  setEnvelopeForm({ mode: 'edit', envelope })
                }
                onArchive={handleArchive}
                onDelete={setDeletingEnvelope}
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

      <EnvelopeFormDialog
        state={envelopeForm}
        sets={sets}
        onClose={() => setEnvelopeForm(null)}
        isPending={
          envelopeForm?.mode === 'edit'
            ? updateEnvelope.isPending
            : createEnvelope.isPending
        }
        onSubmit={(input) => {
          if (envelopeForm?.mode === 'edit') {
            updateEnvelope.mutate(
              { envelopeId: envelopeForm.envelope.id, ...input },
              {
                onSuccess: () => {
                  toast.add({ title: 'Envelope updated' });
                  setEnvelopeForm(null);
                },
                onError: (error) =>
                  toast.add({
                    title: 'Could not update the envelope',
                    description:
                      error instanceof Error
                        ? error.message
                        : 'Please try again.',
                  }),
              },
            );
            return;
          }

          if (envelopeForm?.mode !== 'create') return;
          createEnvelope.mutate(input, {
            onSuccess: () => {
              toast.add({ title: 'Envelope created' });
              setEnvelopeForm(null);
            },
            onError: (error) =>
              toast.add({
                title: 'Could not create the envelope',
                description: errorMessage(error),
              }),
          });
        }}
      />

      <ConfirmDialog
        open={deletingSet !== null}
        onOpenChange={(open) => !open && setDeletingSet(null)}
        title={`Delete ${deletingSet?.name ?? 'envelope set'}?`}
        description="The set and every envelope and allocation inside it will be deleted."
        confirmLabel="Delete set"
        isPending={deleteSet.isPending}
        onConfirm={() => {
          if (!deletingSet) return;
          deleteSet.mutate(deletingSet.id, {
            onSuccess: () => {
              toast.add({ title: 'Envelope set deleted' });
              setDeletingSet(null);
            },
            onError: (error) =>
              toast.add({
                title: 'Could not delete the set',
                description: errorMessage(error),
              }),
          });
        }}
      />

      <ConfirmDialog
        open={deletingEnvelope !== null}
        onOpenChange={(open) => !open && setDeletingEnvelope(null)}
        title={`Delete ${deletingEnvelope?.name ?? 'envelope'}?`}
        description="The envelope and its allocations will be deleted. Transactions that referenced it keep their history but lose the envelope link."
        confirmLabel="Delete envelope"
        isPending={deleteEnvelope.isPending}
        onConfirm={() => {
          if (!deletingEnvelope) return;
          deleteEnvelope.mutate(deletingEnvelope.id, {
            onSuccess: () => {
              toast.add({ title: 'Envelope deleted' });
              setDeletingEnvelope(null);
            },
            onError: (error) =>
              toast.add({
                title: 'Could not delete the envelope',
                description: errorMessage(error),
              }),
          });
        }}
      />
    </div>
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
            Sets group envelopes, usually around one account.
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

function EnvelopeFormDialog({
  state,
  sets,
  onClose,
  isPending,
  onSubmit,
}: {
  state: EnvelopeFormState | null;
  sets: EnvelopeSetWithEnvelopes[];
  onClose: () => void;
  isPending: boolean;
  onSubmit: (input: {
    name: string;
    envelopeSetId: string;
    initialAmountInPaise: number;
  }) => void;
}) {
  const envelope = state?.mode === 'edit' ? state.envelope : null;

  return (
    <Dialog open={state !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {envelope ? 'Edit envelope' : 'New envelope'}
          </DialogTitle>
          <DialogDescription>
            Envelopes hold the money allocated to one category.
          </DialogDescription>
        </DialogHeader>
        {state && (
          <EnvelopeForm
            key={envelope?.id ?? 'new'}
            initialName={envelope?.name ?? ''}
            initialSetId={
              envelope?.envelopeSetId ??
              (state.mode === 'create' ? state.envelopeSetId : '')
            }
            initialAmount={
              envelope ? String(envelope.initialAmountInPaise / 100) : '0'
            }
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

function EnvelopeForm({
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
  onSubmit: (input: {
    name: string;
    envelopeSetId: string;
    initialAmountInPaise: number;
  }) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [setId, setSetId] = useState(initialSetId);
  const [amount, setAmount] = useState(initialAmount);
  const amountInPaise = toPaise(amount);
  const valid =
    name.trim() !== '' &&
    setId !== '' &&
    !Number.isNaN(amountInPaise) &&
    amountInPaise >= 0;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onSubmit({
          name: name.trim(),
          envelopeSetId: setId,
          initialAmountInPaise: amountInPaise,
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
        <Label htmlFor="envelope-amount">Default fill amount (₹)</Label>
        <NumberInput
          id="envelope-amount"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          required
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={!valid || isPending}>
          {isPending ? 'Saving…' : 'Save'}
        </Button>
      </DialogFooter>
    </form>
  );
}
