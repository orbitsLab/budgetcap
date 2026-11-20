'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { DatePicker } from '@budgetcap/ui/components/date-picker';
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
import {
  ArrowDownUpIcon,
  ArrowLeftRightIcon,
  ArrowRightIcon,
  LandmarkIcon,
  Loader2,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { useState } from 'react';
import { useCreateTransaction } from '@/hooks/use-server-transactions';
import {
  currencySymbol,
  formatCurrency,
  fromMinor,
  getLocale,
  quickAmounts,
  toMinor,
} from '@/lib/currency';
import { todayInputValue, toNoonIso } from '@/lib/dates';
import { errorMessage } from '@/lib/errors';

export type MoveKind = 'envelope' | 'account';

/** Something money can move between: an envelope or an account. */
export interface MoveTarget {
  id: string;
  name: string;
  /** Available this month for envelopes, current balance for accounts. */
  balanceMinor: number;
}

/** The chosen source and destination ids; empty string when unset. */
export interface MoveSelection {
  from: string;
  to: string;
}

/**
 * Selection after picking `id` from a list: it fills To when only From is
 * set, otherwise it starts over as the new From.
 */
export function pickTarget(current: MoveSelection, id: string): MoveSelection {
  return current.from && !current.to && id !== current.from
    ? { ...current, to: id }
    : { from: id, to: '' };
}

const copy = {
  envelope: {
    title: 'Move money between envelopes',
    description: "Shift this month's budget when one envelope needs more.",
    icon: ArrowLeftRightIcon,
    noun: 'envelope',
    balance: 'available',
    reasonPlaceholder: 'Cover a dinner overrun…',
  },
  account: {
    title: 'Move money between accounts',
    description:
      'Record a bank transfer, cash withdrawal or deposit. Envelopes stay as they are.',
    icon: LandmarkIcon,
    noun: 'account',
    balance: 'balance',
    reasonPlaceholder: 'ATM withdrawal…',
  },
} as const;

/**
 * Moves money from one envelope or account to another. Shows both balances
 * before and after and blocks moving more than the source holds. From and
 * To are controlled so a side list can fill and highlight them.
 */
export function MoveMoneyForm({
  kind,
  targets,
  selection,
  onSelectionChange,
}: {
  kind: MoveKind;
  targets: MoveTarget[];
  selection: MoveSelection;
  onSelectionChange: (selection: MoveSelection) => void;
}) {
  const text = copy[kind];
  const createTransfer = useCreateTransaction();
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayInputValue);
  const [notes, setNotes] = useState('');

  const { from: fromId, to: toId } = selection;
  const from = targets.find((target) => target.id === fromId);
  const to = targets.find((target) => target.id === toId);
  const amountMinor = toMinor(amount);
  const validAmount = !Number.isNaN(amountMinor) && amountMinor > 0;
  const tooMuch = !!from && validAmount && amountMinor > from.balanceMinor;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validAmount) {
      toast.add({ title: 'Enter an amount greater than zero' });
      return;
    }
    if (!from || !to || from.id === to.id) {
      toast.add({ title: `Pick two different ${text.noun}s` });
      return;
    }
    if (tooMuch) {
      toast.add({
        title: `Not enough in ${from.name}`,
        description: `It has ${formatCurrency(from.balanceMinor)} ${text.balance}.`,
      });
      return;
    }

    createTransfer.mutate(
      {
        type: 'TRANSFER',
        amountMinor,
        ...(kind === 'envelope'
          ? { envelopeId: from.id, toEnvelopeId: to.id }
          : { accountId: from.id, toAccountId: to.id }),
        date: toNoonIso(date),
        notes: notes.trim() || undefined,
      },
      {
        onSuccess: () => {
          toast.add({
            title: 'Money moved',
            description: `${formatCurrency(amountMinor)} from ${from.name} to ${to.name}.`,
          });
          setAmount('');
          setNotes('');
        },
        onError: (error) =>
          toast.add({
            title: 'Could not move the money',
            description: errorMessage(error),
          }),
      },
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted/70 text-muted-foreground ring-1 ring-foreground/5">
            <text.icon className="size-4" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <CardTitle className="text-base font-medium">
              {text.title}
            </CardTitle>
            <CardDescription>{text.description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 items-end gap-2 sm:grid-cols-[1fr_auto_1fr] sm:gap-3">
            <TargetSelect
              id={`${kind}-from`}
              label="From"
              placeholder={`Choose ${text.noun}`}
              value={fromId}
              onChange={(id) =>
                onSelectionChange({ from: id, to: id === toId ? '' : toId })
              }
              targets={targets}
              balanceLabel={text.balance}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="mx-auto size-9 text-muted-foreground"
              aria-label="Swap From and To"
              disabled={!fromId && !toId}
              onClick={() => onSelectionChange({ from: toId, to: fromId })}
            >
              <ArrowDownUpIcon className="size-4 sm:hidden" />
              <ArrowLeftRightIcon className="hidden size-4 sm:block" />
            </Button>
            <TargetSelect
              id={`${kind}-to`}
              label="To"
              placeholder={`Choose ${text.noun}`}
              value={toId}
              onChange={(id) => onSelectionChange({ from: fromId, to: id })}
              targets={targets.filter((target) => target.id !== fromId)}
              balanceLabel={text.balance}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`${kind}-amount`}>
                Amount ({currencySymbol()})
              </Label>
              <NumberInput
                id={`${kind}-amount`}
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                aria-invalid={tooMuch || undefined}
                required
              />
              <div className="flex flex-wrap gap-1.5">
                {quickAmounts().map((quick) => (
                  <QuickAmount
                    key={quick}
                    label={formatCurrency(toMinor(quick)).replace(/\.0+$/, '')}
                    onClick={() => setAmount(String(quick))}
                  />
                ))}
                {from && from.balanceMinor > 0 && (
                  <QuickAmount
                    label={`All ${formatCurrency(from.balanceMinor)}`}
                    onClick={() => setAmount(fromMinor(from.balanceMinor))}
                  />
                )}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`${kind}-date`}>Date</Label>
              <DatePicker
                locale={getLocale()}
                id={`${kind}-date`}
                value={date}
                onChange={setDate}
                clearable={false}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`${kind}-notes`}>Reason (optional)</Label>
            <Input
              id={`${kind}-notes`}
              placeholder={text.reasonPlaceholder}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              autoComplete="off"
            />
          </div>

          {from && to && validAmount && (
            <MovePreview
              from={from}
              to={to}
              amountMinor={amountMinor}
              tooMuch={tooMuch}
            />
          )}

          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              disabled={createTransfer.isPending || tooMuch}
            >
              {createTransfer.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Moving…
                </>
              ) : (
                <>
                  <ArrowRightIcon className="size-4" />
                  {validAmount
                    ? `Move ${formatCurrency(amountMinor)}`
                    : 'Move money'}
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

/** Labelled select of move targets, each with its balance. */
function TargetSelect({
  id,
  label,
  placeholder,
  value,
  onChange,
  targets,
  balanceLabel,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (id: string) => void;
  targets: MoveTarget[];
  balanceLabel: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select
        value={value}
        onValueChange={(next) => onChange(next ?? '')}
        items={targets.map((target) => ({
          value: target.id,
          label: target.name,
        }))}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {targets.map((target) => (
            <SelectItem key={target.id} value={target.id}>
              <span className="flex w-full items-center justify-between gap-4">
                {target.name}
                <span className="text-xs text-muted-foreground tabular-nums">
                  {formatCurrency(target.balanceMinor)} {balanceLabel}
                </span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function QuickAmount({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground tabular-nums transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {label}
    </button>
  );
}

/** Both balances before and after the move. */
function MovePreview({
  from,
  to,
  amountMinor,
  tooMuch,
}: {
  from: MoveTarget;
  to: MoveTarget;
  amountMinor: number;
  tooMuch: boolean;
}) {
  const rows = [
    { target: from, after: from.balanceMinor - amountMinor },
    { target: to, after: to.balanceMinor + amountMinor },
  ];

  return (
    <div className="space-y-2 rounded-lg bg-muted/40 p-3 ring-1 ring-foreground/5">
      <p className="text-xs text-muted-foreground">After this move</p>
      <dl className="space-y-1.5 text-sm">
        {rows.map(({ target, after }) => (
          <div
            key={target.id}
            className="flex items-center justify-between gap-3"
          >
            <dt className="min-w-0 truncate">{target.name}</dt>
            <dd className="flex shrink-0 items-center gap-2 tabular-nums">
              <span className="text-muted-foreground">
                {formatCurrency(target.balanceMinor)}
              </span>
              <ArrowRightIcon
                className="size-3 text-muted-foreground"
                aria-label="becomes"
              />
              <span
                className={cn('font-medium', after < 0 && 'text-destructive')}
              >
                {formatCurrency(after)}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      {tooMuch && (
        <p className="text-xs text-destructive">
          That is more than {from.name} has.
        </p>
      )}
    </div>
  );
}
