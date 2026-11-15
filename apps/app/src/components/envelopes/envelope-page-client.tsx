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
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { toast } from '@budgetcap/ui/components/toast';
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  MailIcon,
  PencilIcon,
  PlusIcon,
  TargetIcon,
  Trash2Icon,
} from '@budgetcap/ui/icons';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { PageHeader } from '@/components/page-header';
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
  useServerEnvelopeSets,
} from '@/hooks/use-server-budget';
import { formatCurrency } from '@/lib/currency';

type EnvelopeFormState =
  | { mode: 'create'; envelopeSetId: string }
  | { mode: 'edit'; envelope: Envelope };

function EnvelopeRow({
  envelope,
  onEdit,
  onArchive,
  onDelete,
}: {
  envelope: Envelope;
  onEdit: (envelope: Envelope) => void;
  onArchive: (envelope: Envelope) => void;
  onDelete: (envelope: Envelope) => void;
}) {
  return (
    <li className="flex items-center justify-between gap-3 py-2.5">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <span className="truncate text-sm font-medium">{envelope.name}</span>
        {envelope.isGoal && (
          <Badge
            variant="secondary"
            className="gap-1 bg-primary/10 text-accent-foreground"
          >
            <TargetIcon className="size-3" />
            Goal
          </Badge>
        )}
        {envelope.isArchived && <Badge variant="outline">Archived</Badge>}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <span className="mr-2 text-xs tabular-nums text-muted-foreground">
          {formatCurrency(envelope.initialAmountInPaise)}
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 text-muted-foreground hover:bg-primary/10 hover:text-accent-foreground"
          aria-label={`Edit ${envelope.name}`}
          onClick={() => onEdit(envelope)}
        >
          <PencilIcon className="size-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 text-muted-foreground hover:bg-primary/10 hover:text-accent-foreground"
          aria-label={
            envelope.isArchived
              ? `Restore ${envelope.name}`
              : `Archive ${envelope.name}`
          }
          onClick={() => onArchive(envelope)}
        >
          {envelope.isArchived ? (
            <ArchiveRestoreIcon className="size-3.5" />
          ) : (
            <ArchiveIcon className="size-3.5" />
          )}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          aria-label={`Delete ${envelope.name}`}
          onClick={() => onDelete(envelope)}
        >
          <Trash2Icon className="size-3.5" />
        </Button>
      </div>
    </li>
  );
}

export function EnvelopePageClient() {
  const setsQuery = useServerEnvelopeSets();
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
            description:
              error instanceof Error ? error.message : 'Please try again.',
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
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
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
        <div className="grid gap-4">
          {sets.map((set) => (
            <Card key={set.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
                <div className="min-w-0">
                  <CardTitle className="flex items-center gap-2 text-base font-medium">
                    <MailIcon className="size-4 shrink-0 text-accent-foreground" />
                    <span className="truncate">{set.name}</span>
                  </CardTitle>
                  <CardDescription>
                    {
                      set.envelopes.filter((envelope) => !envelope.isArchived)
                        .length
                    }{' '}
                    active envelopes · starts on day {set.startsOnDay}
                  </CardDescription>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:bg-primary/10 hover:text-accent-foreground"
                    aria-label={`Add envelope to ${set.name}`}
                    onClick={() =>
                      setEnvelopeForm({
                        mode: 'create',
                        envelopeSetId: set.id,
                      })
                    }
                  >
                    <PlusIcon className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:bg-primary/10 hover:text-accent-foreground"
                    aria-label={`Edit ${set.name}`}
                    onClick={() => openEditSet(set)}
                  >
                    <PencilIcon className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Delete ${set.name}`}
                    onClick={() => setDeletingSet(set)}
                  >
                    <Trash2Icon className="size-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {set.envelopes.length === 0 ? (
                  <p className="py-4 text-sm text-muted-foreground">
                    No envelopes in this set yet.
                  </p>
                ) : (
                  <ul className="divide-y">
                    {set.envelopes.map((envelope) => (
                      <EnvelopeRow
                        key={envelope.id}
                        envelope={envelope}
                        onEdit={(envelope) =>
                          setEnvelopeForm({ mode: 'edit', envelope })
                        }
                        onArchive={handleArchive}
                        onDelete={setDeletingEnvelope}
                      />
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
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
                description:
                  error instanceof Error ? error.message : 'Please try again.',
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
                description:
                  error instanceof Error ? error.message : 'Please try again.',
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
                description:
                  error instanceof Error ? error.message : 'Please try again.',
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
  const amountValue = Number.parseFloat(amount);
  const valid =
    name.trim() !== '' &&
    setId !== '' &&
    !Number.isNaN(amountValue) &&
    amountValue >= 0;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        onSubmit({
          name: name.trim(),
          envelopeSetId: setId,
          initialAmountInPaise: Math.round(amountValue * 100),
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
