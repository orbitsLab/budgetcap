'use client';

import { Badge } from '@budgetcap/ui/components/badge';
import { Button } from '@budgetcap/ui/components/button';
import { Checkbox } from '@budgetcap/ui/components/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@budgetcap/ui/components/table';
import {
  ChevronDownIcon,
  ChevronRightIcon,
  RepeatIcon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { Fragment } from 'react';
import { EmptyState } from '@/components/empty-state';
import type { ServerTransaction } from '@/hooks/use-server-transactions';
import { formatCurrency } from '@/lib/currency';

const typeLabel = {
  INCOME: 'Income',
  EXPENSE: 'Expense',
  TRANSFER: 'Transfer',
} as const;

function relationLabel(transaction: ServerTransaction): string {
  if (transaction.envelope && transaction.toEnvelope) {
    return `${transaction.envelope.name} → ${transaction.toEnvelope.name}`;
  }
  if (transaction.account && transaction.toAccount) {
    return `${transaction.account.name} → ${transaction.toAccount.name}`;
  }
  return (
    transaction.envelope?.name ??
    transaction.toEnvelope?.name ??
    transaction.account?.name ??
    transaction.toAccount?.name ??
    '—'
  );
}

function typeBadgeClass(type: ServerTransaction['type']): string {
  return cn(
    type === 'INCOME' && 'bg-primary/10 text-accent-foreground',
    type === 'EXPENSE' && 'bg-destructive/10 text-destructive',
    type === 'TRANSFER' &&
      'border border-primary/25 bg-primary/5 text-accent-foreground',
  );
}

function amountClass(type: ServerTransaction['type']): string {
  return cn(
    'text-right text-sm font-medium tabular-nums',
    type === 'INCOME' && 'text-accent-foreground',
    type === 'EXPENSE' && 'text-destructive',
  );
}

function amountPrefix(type: ServerTransaction['type']): string {
  if (type === 'INCOME') return '+';
  if (type === 'EXPENSE') return '−';
  return '';
}

function TransactionDetails({
  transaction,
  columnCount,
}: {
  transaction: ServerTransaction;
  columnCount: number;
}) {
  return (
    <TableRow>
      <TableCell colSpan={columnCount} className="bg-muted/30">
        <dl className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs text-muted-foreground">Account</dt>
            <dd>
              {transaction.account?.name ?? transaction.toAccount?.name ?? '—'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Envelope</dt>
            <dd>{relationLabel(transaction)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Notes</dt>
            <dd>{transaction.notes ?? '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Recurring</dt>
            <dd>
              {transaction.isRecurring
                ? `Day ${transaction.recurringDayOfMonth ?? '—'}`
                : 'No'}
            </dd>
          </div>
        </dl>
      </TableCell>
    </TableRow>
  );
}

function TransactionRow({
  transaction,
  isSelected,
  expanded,
  selectable,
  columnCount,
  onSelect,
  onToggle,
}: {
  transaction: ServerTransaction;
  isSelected: boolean;
  expanded: boolean;
  selectable: boolean;
  columnCount: number;
  onSelect: () => void;
  onToggle: () => void;
}) {
  const label =
    transaction.payee ??
    transaction.envelope?.name ??
    typeLabel[transaction.type];

  return (
    <Fragment>
      <TableRow className={cn(isSelected && 'bg-primary/10')}>
        {selectable && (
          <TableCell className="pl-3">
            <Checkbox
              checked={isSelected}
              onCheckedChange={onSelect}
              aria-label={`Select ${label}`}
            />
          </TableCell>
        )}
        <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground sm:table-cell">
          {new Date(transaction.date).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
          })}
        </TableCell>
        <TableCell>
          <div className="flex items-center gap-1.5">
            <span className="max-w-[220px] truncate text-sm font-medium">
              {label}
            </span>
            {transaction.isRecurring && (
              <RepeatIcon
                className="size-3.5 shrink-0 text-muted-foreground"
                aria-label="Recurring"
              />
            )}
          </div>
          {transaction.notes && (
            <p className="max-w-[260px] truncate text-xs text-muted-foreground">
              {transaction.notes}
            </p>
          )}
        </TableCell>
        <TableCell className="hidden md:table-cell">
          <Badge
            variant="secondary"
            className={typeBadgeClass(transaction.type)}
          >
            {typeLabel[transaction.type]}
          </Badge>
        </TableCell>
        <TableCell className="hidden max-w-[220px] truncate text-sm text-muted-foreground lg:table-cell">
          {relationLabel(transaction)}
        </TableCell>
        <TableCell className={amountClass(transaction.type)}>
          {amountPrefix(transaction.type)}
          {formatCurrency(transaction.amountInPaise)}
        </TableCell>
        <TableCell>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:bg-primary/10 hover:text-accent-foreground"
            aria-label={expanded ? 'Hide details' : 'Show details'}
            aria-expanded={expanded}
            onClick={onToggle}
          >
            {expanded ? (
              <ChevronDownIcon className="size-4" />
            ) : (
              <ChevronRightIcon className="size-4" />
            )}
          </Button>
        </TableCell>
      </TableRow>

      {expanded && (
        <TransactionDetails
          transaction={transaction}
          columnCount={columnCount}
        />
      )}
    </Fragment>
  );
}

export function TransactionTable({
  transactions,
  selectedIds,
  setSelectedIds,
  expandedId,
  setExpandedId,
  selectable = true,
}: {
  transactions: ServerTransaction[];
  selectedIds?: Set<string>;
  setSelectedIds?: (ids: Set<string>) => void;
  expandedId: string | null;
  setExpandedId: (id: string | null) => void;
  selectable?: boolean;
}) {
  const selection = selectedIds ?? new Set<string>();
  const allSelected =
    selectable &&
    transactions.length > 0 &&
    transactions.every((transaction) => selection.has(transaction.id));
  const someSelected =
    selectable &&
    transactions.some((transaction) => selection.has(transaction.id)) &&
    !allSelected;
  const columnCount = selectable ? 7 : 6;

  function toggleAll() {
    setSelectedIds?.(
      allSelected
        ? new Set()
        : new Set(transactions.map((transaction) => transaction.id)),
    );
  }

  function toggleOne(id: string) {
    if (!setSelectedIds) return;
    const next = new Set(selection);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  }

  return (
    <div className="overflow-hidden rounded-xl border">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              {selectable && (
                <TableHead className="w-10 pl-3">
                  <Checkbox
                    checked={allSelected}
                    indeterminate={someSelected}
                    onCheckedChange={toggleAll}
                    aria-label="Select all transactions"
                  />
                </TableHead>
              )}
              <TableHead className="hidden sm:table-cell">Date</TableHead>
              <TableHead>Payee</TableHead>
              <TableHead className="hidden md:table-cell">Type</TableHead>
              <TableHead className="hidden lg:table-cell">
                Envelope / account
              </TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>

          <TableBody>
            {transactions.length === 0 && (
              <TableRow>
                <TableCell colSpan={columnCount}>
                  <EmptyState
                    variant="filter"
                    title="No transactions match these filters"
                    description="Clear the filters or log a new transaction."
                    className="py-10"
                  />
                </TableCell>
              </TableRow>
            )}

            {transactions.map((transaction) => (
              <TransactionRow
                key={transaction.id}
                transaction={transaction}
                isSelected={selection.has(transaction.id)}
                expanded={expandedId === transaction.id}
                selectable={selectable}
                columnCount={columnCount}
                onSelect={() => toggleOne(transaction.id)}
                onToggle={() =>
                  setExpandedId(
                    expandedId === transaction.id ? null : transaction.id,
                  )
                }
              />
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
