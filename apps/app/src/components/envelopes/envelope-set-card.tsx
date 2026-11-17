'use client';

import { Badge } from '@budgetcap/ui/components/badge';
import { Button } from '@budgetcap/ui/components/button';
import { Card } from '@budgetcap/ui/components/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@budgetcap/ui/components/dropdown-menu';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { toast } from '@budgetcap/ui/components/toast';
import {
  arrayMove,
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  SortableContext,
  sortableKeyboardCoordinates,
  useSensor,
  useSensors,
  useSortable,
  verticalListSortingStrategy,
} from '@budgetcap/ui/dnd';
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  ChevronDownIcon,
  EllipsisIcon,
  GripVerticalIcon,
  MailIcon,
  PencilIcon,
  PlusIcon,
  TargetIcon,
  Trash2Icon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { useState } from 'react';
import { useReorderEnvelopes } from '@/hooks/use-budget';
import type {
  Envelope,
  EnvelopeSetWithEnvelopes,
} from '@/hooks/use-server-budget';
import { setDefaultTotal } from '@/lib/budget';
import { formatCurrency } from '@/lib/currency';
import { errorMessage } from '@/lib/errors';
import { formatPercent, percentOf } from '@/lib/percent';

interface EnvelopeActions {
  onEdit: (envelope: Envelope) => void;
  onArchive: (envelope: Envelope) => void;
  onDelete: (envelope: Envelope) => void;
}

/**
 * One envelope set: its monthly default total, the active envelopes in
 * their saved order (drag to reorder), an add-envelope row and a folded
 * list of archived envelopes.
 */
export function EnvelopeSetCard({
  set,
  onAddEnvelope,
  onEditSet,
  onDeleteSet,
  ...actions
}: {
  set: EnvelopeSetWithEnvelopes;
  onAddEnvelope: () => void;
  onEditSet: () => void;
  onDeleteSet: () => void;
} & EnvelopeActions) {
  const [showArchived, setShowArchived] = useState(false);
  const active = set.envelopes.filter((envelope) => !envelope.isArchived);
  const archived = set.envelopes.filter((envelope) => envelope.isArchived);
  const total = setDefaultTotal(set);

  return (
    <Card className="gap-0 p-0">
      <div className="flex items-center gap-3 px-5 pt-5 pb-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted/70 text-muted-foreground ring-1 ring-foreground/5">
          <MailIcon className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-medium">{set.name}</h2>
          <p className="truncate text-xs text-muted-foreground">
            {active.length} {active.length === 1 ? 'envelope' : 'envelopes'}
            {' · '}starts on day {set.startsOnDay}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-semibold tabular-nums">
            {formatCurrency(total)}
          </p>
          <p className="text-xs text-muted-foreground">per month</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                className="size-8 shrink-0 text-muted-foreground"
                aria-label={`Actions for ${set.name}`}
              />
            }
          >
            <EllipsisIcon className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44">
            <DropdownMenuItem onClick={onAddEnvelope}>
              <PlusIcon />
              Add envelope
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onEditSet}>
              <PencilIcon />
              Rename set
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={onDeleteSet}>
              <Trash2Icon />
              Delete set
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="px-5 pb-5">
        {active.length > 0 && (
          <SortableEnvelopeList
            envelopeSetId={set.id}
            envelopes={active}
            archivedIds={archived.map((envelope) => envelope.id)}
            setTotal={total}
            {...actions}
          />
        )}

        <button
          type="button"
          onClick={onAddEnvelope}
          className={cn(
            'flex w-full items-center gap-2 rounded-lg border border-dashed px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
            active.length > 0 && 'mt-2',
          )}
        >
          <PlusIcon className="size-4" aria-hidden="true" />
          {active.length === 0 ? 'Add the first envelope' : 'Add envelope'}
        </button>

        {archived.length > 0 && (
          <div className="mt-3">
            <button
              type="button"
              aria-expanded={showArchived}
              onClick={() => setShowArchived((open) => !open)}
              className="inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-xs text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <ChevronDownIcon
                className={cn(
                  'size-3.5 transition-transform',
                  !showArchived && '-rotate-90',
                )}
                aria-hidden="true"
              />
              Archived · {archived.length}
            </button>
            {showArchived && (
              <ul className="mt-1 divide-y">
                {archived.map((envelope) => (
                  <li
                    key={envelope.id}
                    className="flex items-center justify-between gap-3 py-2 pl-8"
                  >
                    <span className="min-w-0 truncate text-sm text-muted-foreground">
                      {envelope.name}
                    </span>
                    <EnvelopeMenu envelope={envelope} {...actions} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

/**
 * Active envelopes of one set in their saved order. Rows can be dragged by
 * their handle, or moved with Space and the arrow keys. Archived envelopes
 * keep their place after the active ones.
 */
function SortableEnvelopeList({
  envelopeSetId,
  envelopes,
  archivedIds,
  setTotal,
  ...actions
}: {
  envelopeSetId: string;
  envelopes: Envelope[];
  archivedIds: string[];
  setTotal: number;
} & EnvelopeActions) {
  const reorder = useReorderEnvelopes();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  function handleDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const ids = envelopes.map((envelope) => envelope.id);
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    reorder.mutate(
      {
        envelopeSetId,
        envelopeIds: [...arrayMove(ids, from, to), ...archivedIds],
      },
      {
        onError: (error) =>
          toast.add({
            title: 'Could not save the new order',
            description: errorMessage(error),
          }),
      },
    );
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            'Press Space to pick up an envelope, use the arrow keys to move it, then Space again to drop it.',
        },
      }}
    >
      <SortableContext
        items={envelopes.map((envelope) => envelope.id)}
        strategy={verticalListSortingStrategy}
      >
        <ul className="divide-y border-t">
          {envelopes.map((envelope) => (
            <EnvelopeRow
              key={envelope.id}
              envelope={envelope}
              setTotal={setTotal}
              {...actions}
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

/** A draggable envelope with its default fill and its share of the set. */
function EnvelopeRow({
  envelope,
  setTotal,
  ...actions
}: { envelope: Envelope; setTotal: number } & EnvelopeActions) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: envelope.id });
  const share = percentOf(envelope.initialAmountInPaise, setTotal);

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: transform
          ? `translate3d(0, ${Math.round(transform.y)}px, 0)`
          : undefined,
        transition,
      }}
      className={cn(
        'relative flex items-center gap-3 bg-card py-2.5',
        isDragging && 'z-10 rounded-md shadow-md ring-1 ring-foreground/10',
      )}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        className="-ml-1.5 flex size-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground/60 hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 active:cursor-grabbing"
        aria-label={`Reorder ${envelope.name}`}
        {...attributes}
        {...listeners}
      >
        <GripVerticalIcon className="size-4" />
      </button>
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span className="min-w-0 truncate text-sm font-medium">
          {envelope.name}
        </span>
        {envelope.isGoal && (
          <Badge
            variant="secondary"
            className="shrink-0 gap-1 bg-primary/10 text-accent-foreground"
          >
            <TargetIcon className="size-3" aria-label="Goal" />
            <span className="hidden sm:inline" aria-hidden="true">
              Goal
            </span>
          </Badge>
        )}
      </div>
      <span
        className="hidden h-1 w-20 shrink-0 overflow-hidden rounded-full bg-muted sm:block"
        title={`${formatPercent(share)} of this set`}
        aria-hidden="true"
      >
        <span
          className="block h-full rounded-full bg-primary/60"
          style={{ width: `${share}%` }}
        />
      </span>
      <span
        className={cn(
          'shrink-0 text-right text-sm tabular-nums sm:w-28',
          envelope.initialAmountInPaise === 0 && 'text-muted-foreground',
        )}
        title="Default monthly fill"
      >
        {formatCurrency(envelope.initialAmountInPaise)}
      </span>
      <EnvelopeMenu envelope={envelope} {...actions} />
    </li>
  );
}

/** Edit, archive or restore, and delete for one envelope. */
function EnvelopeMenu({
  envelope,
  onEdit,
  onArchive,
  onDelete,
}: { envelope: Envelope } & EnvelopeActions) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 text-muted-foreground"
            aria-label={`Actions for ${envelope.name}`}
          />
        }
      >
        <EllipsisIcon className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuItem onClick={() => onEdit(envelope)}>
          <PencilIcon />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onArchive(envelope)}>
          {envelope.isArchived ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
          {envelope.isArchived ? 'Restore' : 'Archive'}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => onDelete(envelope)}
        >
          <Trash2Icon />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Loading state shaped like a set card with `rows` envelope rows. */
export function EnvelopeSetCardSkeleton({ rows }: { rows: number }) {
  return (
    <Card className="gap-0 p-0" aria-hidden="true">
      <div className="flex items-center gap-3 px-5 pt-5 pb-3">
        <Skeleton className="size-9 shrink-0 rounded-lg" />
        <div className="flex-1 space-y-1.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-40" />
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-3.5 w-20" />
          <Skeleton className="ml-auto h-3 w-14" />
        </div>
        <Skeleton className="size-8 rounded-md" />
      </div>
      <div className="px-5 pb-5">
        <div className="divide-y border-t">
          {Array.from({ length: rows }, (_, index) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: placeholders have no identity
              key={index}
              className="flex h-[53px] items-center gap-3"
            >
              <Skeleton className="size-4 rounded-sm" />
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="ml-auto hidden h-1 w-20 rounded-full sm:block" />
              <Skeleton className="ml-auto h-3.5 w-20 sm:ml-0 sm:w-24" />
              <Skeleton className="size-8 rounded-md" />
            </div>
          ))}
        </div>
        <Skeleton className="mt-2 h-10 w-full rounded-lg" />
      </div>
    </Card>
  );
}
