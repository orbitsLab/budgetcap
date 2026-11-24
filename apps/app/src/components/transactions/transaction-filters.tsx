'use client';

import { Button } from '@budgetcap/ui/components/button';
import { Input } from '@budgetcap/ui/components/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@budgetcap/ui/components/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@budgetcap/ui/components/sheet';
import { SearchIcon, SlidersHorizontalIcon, XIcon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { MonthPicker } from '@/components/month-picker';
import type { ServerAccount } from '@/hooks/use-server-accounts';
import type { ServerEnvelope } from '@/hooks/use-server-budget';
import { currencySymbol } from '@/lib/currency';
import type { MonthKey } from '@/lib/dates';
import { formatTransactionDate } from '@/lib/transactions';

/**
 * Search plus type, month, envelope and account filters. Wide screens show
 * every control in one row; phones keep search and open the rest in a sheet.
 */
export function TransactionFilters({
  search,
  setSearch,
  typeFilter,
  setTypeFilter,
  monthFilter,
  setMonthFilter,
  activeMonths,
  dayFilter,
  clearDayFilter,
  envelopeFilter,
  setEnvelopeFilter,
  envelopes,
  accountFilter,
  setAccountFilter,
  accounts,
  onReset,
}: {
  search: string;
  setSearch: (value: string) => void;
  typeFilter: string;
  setTypeFilter: (value: string) => void;
  monthFilter: MonthKey | 'all';
  setMonthFilter: (value: MonthKey | 'all') => void;
  activeMonths: ReadonlySet<string>;
  dayFilter: string | null;
  clearDayFilter: () => void;
  envelopeFilter: string;
  setEnvelopeFilter: (value: string) => void;
  envelopes: ServerEnvelope[];
  accountFilter: string;
  setAccountFilter: (value: string) => void;
  /** Accounts and credit cards to filter by. */
  accounts: Pick<ServerAccount, 'id' | 'name'>[];
  onReset: () => void;
}) {
  const hasFilters =
    search !== '' ||
    typeFilter !== 'all' ||
    monthFilter !== 'all' ||
    dayFilter !== null ||
    envelopeFilter !== 'all' ||
    accountFilter !== 'all';

  const activeCount = [
    typeFilter !== 'all',
    monthFilter !== 'all',
    dayFilter !== null,
    envelopeFilter !== 'all',
    accountFilter !== 'all',
  ].filter(Boolean).length;

  /** Filter controls, full width when `stacked` inside the phone sheet. */
  const controls = (stacked: boolean) => (
    <>
      <Select
        value={typeFilter}
        onValueChange={(value) => setTypeFilter(value ?? 'all')}
        items={[
          { value: 'all', label: 'All types' },
          { value: 'INCOME', label: 'Income' },
          { value: 'EXPENSE', label: 'Expense' },
          { value: 'TRANSFER', label: 'Transfer' },
        ]}
      >
        <SelectTrigger
          className={cn(stacked ? 'w-full' : 'w-[140px]')}
          aria-label="Filter by type"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All types</SelectItem>
          <SelectItem value="INCOME">Income</SelectItem>
          <SelectItem value="EXPENSE">Expense</SelectItem>
          <SelectItem value="TRANSFER">Transfer</SelectItem>
        </SelectContent>
      </Select>

      <MonthPicker
        value={monthFilter}
        onChange={setMonthFilter}
        activeMonths={activeMonths}
        allowAll
        className={cn(
          '[&>button]:h-9 [&>button]:min-w-9',
          stacked && '[&>button:not([aria-label])]:flex-1',
        )}
      />

      {dayFilter && (
        <Button
          variant="secondary"
          size="sm"
          onClick={clearDayFilter}
          aria-label={`Remove the ${formatTransactionDate(`${dayFilter}T12:00:00`, true)} filter`}
        >
          {formatTransactionDate(`${dayFilter}T12:00:00`, true)}
          <XIcon className="size-3.5" />
        </Button>
      )}

      <Select
        value={envelopeFilter}
        onValueChange={(value) => setEnvelopeFilter(value ?? 'all')}
        items={[
          { value: 'all', label: 'All envelopes' },
          ...envelopes.map((envelope) => ({
            value: envelope.id,
            label: envelope.name,
          })),
        ]}
      >
        <SelectTrigger
          className={cn(stacked ? 'w-full' : 'w-[160px]')}
          aria-label="Filter by envelope"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All envelopes</SelectItem>
          {envelopes.map((envelope) => (
            <SelectItem key={envelope.id} value={envelope.id}>
              {envelope.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={accountFilter}
        onValueChange={(value) => setAccountFilter(value ?? 'all')}
        items={[
          { value: 'all', label: 'All accounts' },
          ...accounts.map((account) => ({
            value: account.id,
            label: account.name,
          })),
        ]}
      >
        <SelectTrigger
          className={cn(stacked ? 'w-full' : 'w-[150px]')}
          aria-label="Filter by account"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All accounts</SelectItem>
          {accounts.map((account) => (
            <SelectItem key={account.id} value={account.id}>
              {account.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );

  const clearButton = hasFilters && (
    <Button variant="ghost" size="sm" className="h-9" onClick={onReset}>
      <XIcon className="size-3.5" />
      Clear
    </Button>
  );

  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
      <div className="flex gap-2 lg:contents">
        <div className="relative flex-1 lg:max-w-xs">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search or ${currencySymbol()} amount…`}
            aria-label="Search transactions"
            className="pl-8"
          />
        </div>

        <Sheet>
          <SheetTrigger
            render={<Button variant="outline" className="h-9 lg:hidden" />}
          >
            <SlidersHorizontalIcon className="size-4" />
            Filters
            {activeCount > 0 && (
              <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-medium text-primary-foreground tabular-nums">
                {activeCount}
              </span>
            )}
          </SheetTrigger>
          <SheetContent side="bottom" className="rounded-t-2xl pb-6">
            <SheetHeader>
              <SheetTitle>Filters</SheetTitle>
              <SheetDescription>
                Narrow the list by type, month, envelope or account.
              </SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-3 px-4">
              {controls(true)}
              {clearButton}
            </div>
          </SheetContent>
        </Sheet>
      </div>

      <div className="hidden flex-wrap items-center gap-2 lg:flex">
        {controls(false)}
        {clearButton}
      </div>
    </div>
  );
}
