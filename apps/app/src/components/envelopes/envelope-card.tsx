'use client';

import { Badge } from '@budgetcap/ui/components/badge';
import { Button } from '@budgetcap/ui/components/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@budgetcap/ui/components/dialog';
import { Progress } from '@budgetcap/ui/components/progress';
import { PencilIcon, Trash2Icon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { motion } from '@budgetcap/ui/motion';
import { useState } from 'react';
import type { Envelope } from '@/lib/seed';
import { colorMap, iconMap } from './envelope-utils';

export type CardSize = 'sm' | 'md' | 'lg';

export function ConfirmDeleteModal({
  open,
  onOpenChange,
  title,
  description,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md overflow-hidden p-0 gap-0 rounded-2xl">
        <div className="flex items-start gap-4 p-6">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
            <Trash2Icon className="size-5" />
          </div>
          <div className="space-y-1 text-left min-w-0 flex-1 pr-2">
            <DialogTitle className="text-base font-bold text-foreground">
              {title}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
              {description}
            </DialogDescription>
          </div>
        </div>

        <div className="flex flex-row items-center justify-end gap-2 border-t bg-muted/20 px-6 py-4">
          <DialogClose
            render={
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8.5 px-4 text-xs font-medium cursor-pointer"
              >
                Cancel
              </Button>
            }
          />
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
            className="h-8.5 px-4 gap-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
          >
            <Trash2Icon className="size-3.5" />
            Delete
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CompactEnvelopeCard({
  envelope,
  index,
  onEdit,
  onDelete,
}: {
  envelope: Envelope;
  index: number;
  onEdit?: (envelope: Envelope) => void;
  onDelete?: (id: string) => void;
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const cfg = colorMap[envelope.color];
  const pct = Math.min(
    Math.round((envelope.spent / envelope.budgeted) * 100),
    100,
  );
  const isOver = envelope.spent > envelope.budgeted;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.04, duration: 0.25 }}
        className="group relative flex items-center justify-between gap-3 rounded-xl border bg-card p-3 shadow-xs transition-all hover:shadow-md"
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-lg shadow-2xs transition-transform group-hover:scale-105',
              cfg.bg,
              cfg.text,
            )}
          >
            {iconMap[envelope.icon]}
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-bold text-foreground">
                {envelope.name}
              </p>
              <span
                className={cn(
                  'shrink-0 text-[10px] font-semibold tabular-nums',
                  isOver
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400',
                )}
              >
                {isOver ? `${pct}% (Over)` : `${pct}%`}
              </span>
            </div>
            <Progress
              value={pct}
              className={cn(
                'h-1.5 bg-muted/50 rounded-full',
                isOver
                  ? '[&_[data-slot=progress-indicator]]:bg-rose-500'
                  : cfg.progress,
              )}
            />
            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
              <span>Spent: ${envelope.spent.toLocaleString('en-US')}</span>
              <span>Budget: ${envelope.budgeted.toLocaleString('en-US')}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-0.5">
          {onEdit && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 opacity-70 group-hover:opacity-100 hover:text-foreground hover:bg-muted transition-opacity"
              onClick={() => onEdit(envelope)}
              title="Edit envelope"
            >
              <PencilIcon className="size-3.5" />
            </Button>
          )}

          {onDelete && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 opacity-70 group-hover:opacity-100 hover:text-rose-600 hover:bg-rose-500/10 transition-opacity"
              onClick={() => setDeleteOpen(true)}
              title="Delete envelope"
            >
              <Trash2Icon className="size-3.5" />
            </Button>
          )}
        </div>
      </motion.div>

      {onDelete && (
        <ConfirmDeleteModal
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title={`Delete "${envelope.name}"?`}
          description="Are you sure you want to delete this envelope category? This action cannot be undone."
          onConfirm={() => onDelete(envelope.id)}
        />
      )}
    </>
  );
}

function LargeEnvelopeCard({
  envelope,
  index,
  onEdit,
  onDelete,
}: {
  envelope: Envelope;
  index: number;
  onEdit?: (envelope: Envelope) => void;
  onDelete?: (id: string) => void;
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const cfg = colorMap[envelope.color];
  const pct = Math.min(
    Math.round((envelope.spent / envelope.budgeted) * 100),
    100,
  );
  const remaining = envelope.budgeted - envelope.spent;
  const isOver = envelope.spent > envelope.budgeted;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          delay: index * 0.05,
          duration: 0.35,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="group relative overflow-hidden rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'flex size-12 shrink-0 items-center justify-center rounded-2xl shadow-xs transition-transform group-hover:scale-105',
                cfg.bg,
                cfg.text,
              )}
            >
              <span className="scale-125">{iconMap[envelope.icon]}</span>
            </div>
            <div>
              <p className="text-base font-bold text-foreground">
                {envelope.name}
              </p>
              {envelope.notes && (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {envelope.notes}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <Badge
              variant="outline"
              className={cn('text-[10px] capitalize font-medium', cfg.badge)}
            >
              {envelope.period}
            </Badge>
            {onEdit && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 opacity-70 group-hover:opacity-100 hover:text-foreground hover:bg-muted transition-opacity"
                onClick={() => onEdit(envelope)}
                title="Edit envelope"
              >
                <PencilIcon className="size-3.5" />
              </Button>
            )}
            {onDelete && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 opacity-70 group-hover:opacity-100 hover:text-rose-600 hover:bg-rose-500/10 transition-opacity"
                onClick={() => setDeleteOpen(true)}
                title="Delete envelope"
              >
                <Trash2Icon className="size-3.5" />
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-2 rounded-xl bg-muted/20 p-3 border border-border/40">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground font-medium">
              Spent:{' '}
              <strong className="text-foreground font-semibold">
                ${envelope.spent.toLocaleString('en-US')}
              </strong>
            </span>
            <span
              className={cn(
                'font-bold tabular-nums',
                isOver
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400',
              )}
            >
              {isOver
                ? `$${Math.abs(remaining).toLocaleString('en-US')} over`
                : `$${remaining.toLocaleString('en-US')} left`}
            </span>
          </div>
          <Progress
            value={pct}
            className={cn(
              'h-2.5 rounded-full bg-muted/50',
              isOver
                ? '[&_[data-slot=progress-indicator]]:bg-rose-500'
                : cfg.progress,
            )}
          />
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-muted-foreground font-medium">
              {pct}% of limit used
            </span>
            <span className="font-semibold tabular-nums text-foreground">
              Target: ${envelope.budgeted.toLocaleString('en-US')}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <div className="rounded-xl border bg-background/50 p-2.5">
            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
              Spent
            </p>
            <p className="mt-0.5 text-sm font-bold tabular-nums">
              ${envelope.spent.toLocaleString('en-US')}
            </p>
          </div>
          <div className="rounded-xl border bg-background/50 p-2.5">
            <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
              {isOver ? 'Overage' : 'Remaining'}
            </p>
            <p
              className={cn(
                'mt-0.5 text-sm font-bold tabular-nums',
                isOver
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400',
              )}
            >
              ${Math.abs(remaining).toLocaleString('en-US')}
            </p>
          </div>
        </div>
      </motion.div>

      {onDelete && (
        <ConfirmDeleteModal
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title={`Delete "${envelope.name}"?`}
          description="Are you sure you want to delete this envelope category? This action cannot be undone."
          onConfirm={() => onDelete(envelope.id)}
        />
      )}
    </>
  );
}

function DefaultEnvelopeCard({
  envelope,
  index,
  onEdit,
  onDelete,
}: {
  envelope: Envelope;
  index: number;
  onEdit?: (envelope: Envelope) => void;
  onDelete?: (id: string) => void;
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const cfg = colorMap[envelope.color];
  const pct = Math.min(
    Math.round((envelope.spent / envelope.budgeted) * 100),
    100,
  );
  const remaining = envelope.budgeted - envelope.spent;
  const isOver = envelope.spent > envelope.budgeted;

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          delay: index * 0.05,
          duration: 0.35,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="group relative overflow-hidden rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-md space-y-3.5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'flex size-10 shrink-0 items-center justify-center rounded-xl shadow-2xs transition-transform group-hover:scale-105',
                cfg.bg,
                cfg.text,
              )}
            >
              {iconMap[envelope.icon]}
            </div>
            <div>
              <p className="font-bold text-sm leading-tight text-foreground">
                {envelope.name}
              </p>
              {envelope.notes && (
                <p className="mt-0.5 text-[11px] text-muted-foreground line-clamp-1">
                  {envelope.notes}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1">
            <Badge
              variant="outline"
              className={cn('text-[10px] capitalize font-medium', cfg.badge)}
            >
              {envelope.period}
            </Badge>
            {onEdit && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 opacity-70 group-hover:opacity-100 hover:text-foreground hover:bg-muted transition-opacity"
                onClick={() => onEdit(envelope)}
                title="Edit envelope"
              >
                <PencilIcon className="size-3.5" />
              </Button>
            )}
            {onDelete && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-7 opacity-70 group-hover:opacity-100 hover:text-rose-600 hover:bg-rose-500/10 transition-opacity"
                onClick={() => setDeleteOpen(true)}
                title="Delete envelope"
              >
                <Trash2Icon className="size-3.5" />
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-2 rounded-xl bg-muted/20 p-2.5 border border-border/40">
          <Progress
            value={pct}
            className={cn(
              'h-2 bg-muted/50 rounded-full',
              isOver
                ? '[&_[data-slot=progress-indicator]]:bg-rose-500'
                : cfg.progress,
            )}
          />
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              Spent:{' '}
              <strong className="font-semibold text-foreground tabular-nums">
                ${envelope.spent.toLocaleString('en-US')}
              </strong>
            </span>
            <span
              className={cn(
                'font-bold tabular-nums',
                isOver
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400',
              )}
            >
              {isOver
                ? `$${Math.abs(remaining).toLocaleString('en-US')} over`
                : `$${remaining.toLocaleString('en-US')} left`}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between border-t pt-2.5 text-xs">
          <span className="text-muted-foreground font-medium">
            Budget Limit
          </span>
          <span className="font-bold tabular-nums text-foreground">
            ${envelope.budgeted.toLocaleString('en-US')}{' '}
            <span className="text-[10px] font-normal text-muted-foreground">
              {envelope.currency}
            </span>
          </span>
        </div>
      </motion.div>

      {onDelete && (
        <ConfirmDeleteModal
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          title={`Delete "${envelope.name}"?`}
          description="Are you sure you want to delete this envelope category? This action cannot be undone."
          onConfirm={() => onDelete(envelope.id)}
        />
      )}
    </>
  );
}

export function EnvelopeCard({
  envelope,
  index = 0,
  size = 'md',
  onEdit,
  onDelete,
}: {
  envelope: Envelope;
  index?: number;
  size?: CardSize;
  onEdit?: (envelope: Envelope) => void;
  onDelete?: (id: string) => void;
}) {
  if (size === 'sm') {
    return (
      <CompactEnvelopeCard
        envelope={envelope}
        index={index}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );
  }

  if (size === 'lg') {
    return (
      <LargeEnvelopeCard
        envelope={envelope}
        index={index}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );
  }

  return (
    <DefaultEnvelopeCard
      envelope={envelope}
      index={index}
      onEdit={onEdit}
      onDelete={onDelete}
    />
  );
}
