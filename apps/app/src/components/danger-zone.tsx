'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@budgetcap/ui/components/dialog';
import { Input } from '@budgetcap/ui/components/input';
import { Label } from '@budgetcap/ui/components/label';
import { TriangleAlertIcon } from '@budgetcap/ui/icons';
import { useId, useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';

/** Outline button with red text, used for every Danger zone action. */
const dangerButtonClass =
  'shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive dark:hover:bg-destructive/15';

/** Red-bordered list of actions that are hard or impossible to undo. */
export function DangerZone({ children }: { children: React.ReactNode }) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <h2 id={headingId} className="text-base font-medium">
        Danger zone
      </h2>
      <div className="divide-y divide-destructive/20 rounded-xl border border-destructive/40 bg-card">
        {children}
      </div>
    </section>
  );
}

/** One action in the Danger zone: what it does on the left, its button on the right. */
export function DangerZoneRow({
  title,
  description,
  actionLabel,
  onAction,
  disabled = false,
}: {
  title: string;
  description: React.ReactNode;
  actionLabel: string;
  onAction: () => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-0.5">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-sm text-muted-foreground text-pretty">
          {description}
        </p>
      </div>
      <Button
        variant="outline"
        className={dangerButtonClass}
        disabled={disabled}
        onClick={onAction}
      >
        {actionLabel}
      </Button>
    </div>
  );
}

type DeleteStep = 'intent' | 'effects' | 'confirm';

/**
 * Deletes an account, card, envelope or goal. With no transactions it is a
 * single confirm. With transactions it takes three steps: say you want to
 * delete it, read what else is deleted, then type its name.
 */
export function DeleteDialog({
  open,
  onOpenChange,
  noun,
  name,
  icon,
  stats,
  transactionCount,
  effects,
  onConfirm,
  isPending,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** What is being deleted, such as "account". */
  noun: string;
  name: string;
  icon: React.ReactNode;
  /** One line under the name, such as the balance and transaction count. */
  stats: React.ReactNode;
  transactionCount: number;
  /** What deleting it also does, one sentence each. */
  effects: React.ReactNode[];
  /** Called with whether the item's transactions are deleted too. */
  onConfirm: (withTransactions: boolean) => void;
  isPending: boolean;
}) {
  if (transactionCount === 0) {
    return (
      <ConfirmDialog
        open={open}
        onOpenChange={onOpenChange}
        title={`Delete ${name}?`}
        description={`The ${noun} is removed for good.`}
        confirmLabel={`Delete ${noun}`}
        isPending={isPending}
        onConfirm={() => onConfirm(false)}
      />
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0 sm:max-w-md">
        {open && (
          <DeleteSteps
            noun={noun}
            name={name}
            icon={icon}
            stats={stats}
            effects={effects}
            isPending={isPending}
            onConfirm={() => onConfirm(true)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function DeleteSteps({
  noun,
  name,
  icon,
  stats,
  effects,
  isPending,
  onConfirm,
}: {
  noun: string;
  name: string;
  icon: React.ReactNode;
  stats: React.ReactNode;
  effects: React.ReactNode[];
  isPending: boolean;
  onConfirm: () => void;
}) {
  const [step, setStep] = useState<DeleteStep>('intent');
  const [typed, setTyped] = useState('');
  const inputId = useId();
  const matches = typed.trim() === name.trim();

  return (
    <>
      <DialogTitle className="border-b px-4 py-3.5 pr-12 leading-snug">
        Delete {name}
      </DialogTitle>

      <div className="flex flex-col items-center gap-2 px-4 pt-6 pb-5 text-center">
        <span
          className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground [&_svg]:size-5"
          aria-hidden="true"
        >
          {icon}
        </span>
        <p className="text-lg font-semibold break-words text-balance">{name}</p>
        <p className="text-sm text-muted-foreground tabular-nums">{stats}</p>
      </div>

      <div className="space-y-4 border-t p-4">
        {step === 'intent' && (
          <Button
            variant="outline"
            className="w-full"
            onClick={() => setStep('effects')}
          >
            I want to delete this {noun}
          </Button>
        )}

        {step === 'effects' && (
          <>
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm font-medium"
            >
              <TriangleAlertIcon
                className="mt-0.5 size-4 shrink-0 text-destructive"
                aria-hidden="true"
              />
              Read this first. Deleting cannot be undone.
            </div>
            <ul className="space-y-2 border-l-2 border-border pl-4 text-sm text-muted-foreground text-pretty">
              {effects.map((effect, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: static list
                <li key={index}>{effect}</li>
              ))}
            </ul>
            <Button
              variant="outline"
              className="w-full"
              autoFocus
              onClick={() => setStep('confirm')}
            >
              I have read and understand these effects
            </Button>
          </>
        )}

        {step === 'confirm' && (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (matches && !isPending) onConfirm();
            }}
          >
            <Label htmlFor={inputId} className="block leading-snug">
              To confirm, type “{name}” in the box below
            </Label>
            <Input
              id={inputId}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              autoFocus
              className="border-destructive/60 focus-visible:border-destructive focus-visible:ring-destructive/30"
            />
            <Button
              type="submit"
              variant="destructive"
              className="w-full"
              disabled={!matches || isPending}
            >
              {isPending ? 'Deleting…' : `Delete this ${noun}`}
            </Button>
          </form>
        )}
      </div>
    </>
  );
}
