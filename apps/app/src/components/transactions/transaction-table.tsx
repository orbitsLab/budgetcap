'use client';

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
  ArrowDownIcon,
  ArrowLeftRightIcon,
  ArrowUpIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ChevronsUpDownIcon,
  CopyPlusIcon,
  PencilIcon,
  RepeatIcon,
  Trash2Icon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { Fragment, useMemo, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import type { ServerTransaction } from '@/hooks/use-server-transactions';
import { formatCurrency, getLocale } from '@/lib/currency';
import { formatMonthKey, type MonthKey } from '@/lib/dates';
import {
  formatTransactionDate,
  isRecurringTransaction,
  signedAmount,
  transactionNotes,
  transactionRoute,
  transactionTitle,
} from '@/lib/transactions';

type SortKey = 'date' | 'payee' | 'amount';
type Sort = { key: SortKey; direction: 'asc' | 'desc' };

/** Copy of `transactions` ordered by `sort`; ties keep their original order. */
function sortTransactions(
  transactions: ServerTransaction[],
  sort: Sort,
): ServerTransaction[] {
  const factor = sort.direction === 'asc' ? 1 : -1;
  return transactions.toSorted((a, b) => {
    if (sort.key === 'amount') {
      return (a.amountMinor - b.amountMinor) * factor;
    }
    if (sort.key === 'payee') {
      return (
        transactionTitle(a).localeCompare(transactionTitle(b), getLocale()) *
        factor
      );
    }
    return a.date.localeCompare(b.date) * factor;
  });
}

interface MonthGroup {
  month: MonthKey;
  count: number;
  income: number;
  spending: number;
}

/**
 * Month headers keyed by the index of each month's first row, with that
 * month's count, income and expenses. Expects rows in date order.
 */
function monthGroups(rows: ServerTransaction[]): Map<number, MonthGroup> {
  const groups = new Map<number, MonthGroup>();
  let current: MonthGroup | null = null;
  rows.forEach((transaction, index) => {
    const month = transaction.date.slice(0, 7) as MonthKey;
    if (current?.month !== month) {
      current = { month, count: 0, income: 0, spending: 0 };
      groups.set(index, current);
    }
    current.count += 1;
    if (transaction.type === 'INCOME')
      current.income += transaction.amountMinor;
    if (transaction.type === 'EXPENSE')
      current.spending += transaction.amountMinor;
  });
  return groups;
}

/** Column header that sorts the table and reports the order to assistive tech. */
function SortableHead({
  label,
  sortKey,
  sort,
  onSort,
  className,
}: {
  label: string;
  sortKey: SortKey;
  sort: Sort;
  onSort: (key: SortKey) => void;
  className?: string;
}) {
  const active = sort.key === sortKey;
  const Icon = !active
    ? ChevronsUpDownIcon
    : sort.direction === 'asc'
      ? ArrowUpIcon
      : ArrowDownIcon;

  return (
    <TableHead
      className={className}
      aria-sort={
        active
          ? sort.direction === 'asc'
            ? 'ascending'
            : 'descending'
          : 'none'
      }
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn(
          'inline-flex items-center gap-1 rounded-sm hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
          active && 'text-foreground',
        )}
      >
        {label}
        <Icon
          className={cn('size-3.5', !active && 'text-muted-foreground/60')}
        />
      </button>
    </TableHead>
  );
}

function amountClass(type: ServerTransaction['type']): string {
  return cn(
    'text-right text-sm font-medium tabular-nums',
    type === 'INCOME' && 'text-accent-foreground',
    type === 'EXPENSE' && 'text-destructive',
  );
}

function recurringLabel(transaction: ServerTransaction): string {
  if (transaction.isRecurring) {
    return `Every month on day ${transaction.recurringDayOfMonth ?? '—'}`;
  }
  if (transaction.recurringParentId) {
    return transaction.recurringPeriod
      ? `Generated for ${transaction.recurringPeriod}`
      : 'Generated from a recurring entry';
  }
  return 'No';
}

function TransactionDetails({
  transaction,
  columnCount,
  onEdit,
  onDelete,
  onRepeat,
}: {
  transaction: ServerTransaction;
  columnCount: number;
  onEdit?: () => void;
  onDelete?: () => void;
  onRepeat?: () => void;
}) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={columnCount} className="bg-muted/30 px-4 py-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <dl className="grid flex-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Account</dt>
              <dd className="truncate">
                {transaction.account?.name ??
                  transaction.toAccount?.name ??
                  transaction.creditCard?.name ??
                  '—'}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Envelope</dt>
              <dd className="truncate">
                {transaction.envelope || transaction.toEnvelope
                  ? transactionRoute({
                      ...transaction,
                      account: null,
                      toAccount: null,
                      creditCard: null,
                    })
                  : 'Uncategorised'}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Notes</dt>
              <dd className="whitespace-normal break-words">
                {transactionNotes(transaction) ?? '—'}
              </dd>
            </div>
            <div className="min-w-0">
              <dt className="text-xs text-muted-foreground">Recurring</dt>
              <dd>{recurringLabel(transaction)}</dd>
            </div>
          </dl>
          {(onEdit || onDelete || onRepeat) && (
            <div className="flex shrink-0 flex-wrap gap-2">
              {onRepeat && transaction.type !== 'TRANSFER' && (
                <Button variant="outline" size="sm" onClick={onRepeat}>
                  <CopyPlusIcon className="size-3.5" />
                  Repeat
                </Button>
              )}
              {onEdit && (
                <Button variant="outline" size="sm" onClick={onEdit}>
                  <PencilIcon className="size-3.5" />
                  Edit
                </Button>
              )}
              {onDelete && (
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  onClick={onDelete}
                >
                  <Trash2Icon className="size-3.5" />
                  Delete
                </Button>
              )}
            </div>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}

/** Text button that narrows the list to one envelope or account. */
function FilterLink({
  label,
  onClick,
  className,
}: {
  label: string;
  onClick?: () => void;
  className?: string;
}) {
  if (!onClick)
    return <span className={cn('truncate', className)}>{label}</span>;
  return (
    <button
      type="button"
      onClick={onClick}
      title={`Show only ${label}`}
      className={cn(
        'max-w-full truncate rounded-sm text-left underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
        className,
      )}
    >
      {label}
    </button>
  );
}

/** The from → to route of a transfer; clicking filters by its source. */
function TransferRoute({
  transaction,
  onFilterEnvelope,
  onFilterAccount,
}: {
  transaction: ServerTransaction;
  onFilterEnvelope?: (id: string) => void;
  onFilterAccount?: (id: string) => void;
}) {
  const isEnvelopeTransfer = !!(transaction.envelope && transaction.toEnvelope);
  const source = isEnvelopeTransfer
    ? transaction.envelope
    : transaction.account;
  const apply = isEnvelopeTransfer ? onFilterEnvelope : onFilterAccount;
  return (
    <FilterLink
      label={transactionRoute(transaction)}
      onClick={source && apply ? () => apply(source.id) : undefined}
      className="block text-sm text-muted-foreground"
    />
  );
}

/**
 * Where the money went: the envelope (or "Uncategorised") with the account
 * under it, just the account for income with no envelope, or the from → to
 * route for transfers. Names filter the list.
 */
function EnvelopeCell({
  transaction,
  onFilterEnvelope,
  onFilterAccount,
}: {
  transaction: ServerTransaction;
  onFilterEnvelope?: (id: string) => void;
  onFilterAccount?: (id: string) => void;
}) {
  const { envelope, account, creditCard } = transaction;

  if (transaction.type === 'TRANSFER') {
    return (
      <TransferRoute
        transaction={transaction}
        onFilterEnvelope={onFilterEnvelope}
        onFilterAccount={onFilterAccount}
      />
    );
  }

  // Income usually lands in an account, not an envelope.
  const accountOnly = transaction.type === 'INCOME' && !envelope;

  return (
    <div className="flex min-w-0 flex-col items-start">
      {accountOnly ? null : envelope ? (
        <FilterLink
          label={envelope.name}
          onClick={
            onFilterEnvelope ? () => onFilterEnvelope(envelope.id) : undefined
          }
          className="text-sm"
        />
      ) : (
        <span className="text-sm text-muted-foreground/70 italic">
          Uncategorised
        </span>
      )}
      {account && (
        <FilterLink
          label={account.name}
          onClick={
            onFilterAccount ? () => onFilterAccount(account.id) : undefined
          }
          className={cn(
            'text-muted-foreground',
            accountOnly ? 'text-sm' : 'text-xs',
          )}
        />
      )}
      {creditCard && (
        <FilterLink
          label={creditCard.name}
          onClick={
            onFilterAccount ? () => onFilterAccount(creditCard.id) : undefined
          }
          className="text-xs text-muted-foreground"
        />
      )}
    </div>
  );
}

function TransactionRow({
  transaction,
  isSelected,
  expanded,
  selectable,
  grouped,
  columnCount,
  onSelect,
  onToggle,
  onEdit,
  onDelete,
  onRepeat,
  onFilterEnvelope,
  onFilterAccount,
}: {
  transaction: ServerTransaction;
  isSelected: boolean;
  expanded: boolean;
  selectable: boolean;
  /** Rows sit under a month header, so the date drops the year. */
  grouped: boolean;
  columnCount: number;
  onSelect: () => void;
  onToggle: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onRepeat?: () => void;
  onFilterEnvelope?: (id: string) => void;
  onFilterAccount?: (id: string) => void;
}) {
  const label = transactionTitle(transaction);
  const notes = transactionNotes(transaction);
  // Phones have no envelope column, so the envelope joins the date line.
  const mobileDetail =
    transaction.type === 'TRANSFER'
      ? transactionRoute(transaction)
      : (transaction.envelope?.name ?? notes);

  return (
    <Fragment>
      <TableRow
        className={cn('cursor-pointer', isSelected && 'bg-primary/10')}
        onClick={(e) => {
          // Clicks on the checkbox and buttons keep their own behaviour.
          if ((e.target as HTMLElement).closest('button, [role="checkbox"]')) {
            return;
          }
          onToggle();
        }}
      >
        {selectable && (
          <TableCell className="pl-3">
            <Checkbox
              checked={isSelected}
              onCheckedChange={onSelect}
              aria-label={`Select ${label}`}
            />
          </TableCell>
        )}
        <TableCell className="hidden w-24 whitespace-nowrap text-sm text-muted-foreground tabular-nums sm:table-cell">
          {formatTransactionDate(transaction.date, !grouped)}
        </TableCell>
        {/* max-w-0 + w-full lets the payee shrink and truncate on phones. */}
        <TableCell className="w-full max-w-0">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="truncate text-sm font-medium">{label}</span>
            {transaction.type === 'TRANSFER' && (
              <ArrowLeftRightIcon
                className="size-3.5 shrink-0 text-muted-foreground"
                aria-label="Transfer"
              />
            )}
            {isRecurringTransaction(transaction) && (
              <RepeatIcon
                className="size-3.5 shrink-0 text-muted-foreground"
                aria-label="Recurring"
              />
            )}
          </div>
          <p className="truncate text-xs text-muted-foreground sm:hidden">
            {formatTransactionDate(transaction.date)}
            {mobileDetail ? ` · ${mobileDetail}` : ''}
          </p>
          {notes && (
            <p className="hidden truncate text-xs text-muted-foreground sm:block">
              {notes}
            </p>
          )}
        </TableCell>
        <TableCell className="hidden w-56 max-w-56 md:table-cell">
          <EnvelopeCell
            transaction={transaction}
            onFilterEnvelope={onFilterEnvelope}
            onFilterAccount={onFilterAccount}
          />
        </TableCell>
        <TableCell
          className={cn('whitespace-nowrap', amountClass(transaction.type))}
        >
          {signedAmount(transaction)}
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
          onEdit={onEdit}
          onDelete={onDelete}
          onRepeat={onRepeat}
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
  onEdit,
  onDelete,
  onRepeat,
  onFilterEnvelope,
  onFilterAccount,
}: {
  transactions: ServerTransaction[];
  selectedIds?: Set<string>;
  setSelectedIds?: (ids: Set<string>) => void;
  expandedId: string | null;
  setExpandedId: (id: string | null) => void;
  selectable?: boolean;
  onEdit?: (transaction: ServerTransaction) => void;
  onDelete?: (transaction: ServerTransaction) => void;
  onRepeat?: (transaction: ServerTransaction) => void;
  onFilterEnvelope?: (id: string) => void;
  onFilterAccount?: (id: string) => void;
}) {
  const [sort, setSort] = useState<Sort>({ key: 'date', direction: 'desc' });
  const rows = useMemo(
    () => sortTransactions(transactions, sort),
    [transactions, sort],
  );
  // Month subtotals only make sense while rows are in date order.
  const groups = useMemo(
    () => (sort.key === 'date' ? monthGroups(rows) : null),
    [rows, sort.key],
  );

  function toggleSort(key: SortKey) {
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: key === 'payee' ? 'asc' : 'desc' },
    );
  }

  const selection = selectedIds ?? new Set<string>();
  const allSelected =
    selectable &&
    transactions.length > 0 &&
    transactions.every((transaction) => selection.has(transaction.id));
  const someSelected =
    selectable &&
    transactions.some((transaction) => selection.has(transaction.id)) &&
    !allSelected;
  const columnCount = selectable ? 6 : 5;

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
              <SortableHead
                label="Date"
                sortKey="date"
                sort={sort}
                onSort={toggleSort}
                className="hidden sm:table-cell"
              />
              <SortableHead
                label="Payee"
                sortKey="payee"
                sort={sort}
                onSort={toggleSort}
              />
              <TableHead className="hidden md:table-cell">Envelope</TableHead>
              <SortableHead
                label="Amount"
                sortKey="amount"
                sort={sort}
                onSort={toggleSort}
                className="text-right md:pl-6"
              />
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

            {rows.map((transaction, index) => {
              const group = groups?.get(index);
              return (
                <Fragment key={transaction.id}>
                  {group && (
                    <TableRow className="bg-muted/30 hover:bg-muted/30">
                      <TableCell
                        colSpan={columnCount}
                        className="py-2 text-xs whitespace-normal text-muted-foreground"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5">
                          <span className="font-medium text-foreground">
                            {formatMonthKey(group.month)}
                          </span>
                          <span className="tabular-nums">
                            {group.count}{' '}
                            {group.count === 1 ? 'transaction' : 'transactions'}
                            {group.income > 0 &&
                              ` · in ${formatCurrency(group.income)}`}
                            {group.spending > 0 &&
                              ` · out ${formatCurrency(group.spending)}`}
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                  <TransactionRow
                    transaction={transaction}
                    isSelected={selection.has(transaction.id)}
                    expanded={expandedId === transaction.id}
                    selectable={selectable}
                    grouped={!!groups}
                    columnCount={columnCount}
                    onSelect={() => toggleOne(transaction.id)}
                    onToggle={() =>
                      setExpandedId(
                        expandedId === transaction.id ? null : transaction.id,
                      )
                    }
                    onEdit={onEdit && (() => onEdit(transaction))}
                    onDelete={onDelete && (() => onDelete(transaction))}
                    onRepeat={onRepeat && (() => onRepeat(transaction))}
                    onFilterEnvelope={onFilterEnvelope}
                    onFilterAccount={onFilterAccount}
                  />
                </Fragment>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
