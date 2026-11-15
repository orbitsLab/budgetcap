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
import { XIcon } from '@budgetcap/ui/icons';
import type { ServerAccount } from '@/hooks/use-server-accounts';
import type { ServerEnvelope } from '@/hooks/use-server-budget';

export function TransactionFilters({
  search,
  setSearch,
  typeFilter,
  setTypeFilter,
  monthFilter,
  setMonthFilter,
  months,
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
  monthFilter: string;
  setMonthFilter: (value: string) => void;
  months: { value: string; label: string }[];
  envelopeFilter: string;
  setEnvelopeFilter: (value: string) => void;
  envelopes: ServerEnvelope[];
  accountFilter: string;
  setAccountFilter: (value: string) => void;
  accounts: ServerAccount[];
  onReset: () => void;
}) {
  const hasFilters =
    search !== '' ||
    typeFilter !== 'all' ||
    monthFilter !== 'all' ||
    envelopeFilter !== 'all' ||
    accountFilter !== 'all';

  return (
    <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search payee or notes…"
        aria-label="Search transactions"
        className="lg:max-w-xs"
      />

      <div className="flex flex-wrap gap-2">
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
          <SelectTrigger className="w-[140px]" aria-label="Filter by type">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="INCOME">Income</SelectItem>
            <SelectItem value="EXPENSE">Expense</SelectItem>
            <SelectItem value="TRANSFER">Transfer</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={monthFilter}
          onValueChange={(value) => setMonthFilter(value ?? 'all')}
          items={[{ value: 'all', label: 'All months' }, ...months]}
        >
          <SelectTrigger className="w-[150px]" aria-label="Filter by month">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All months</SelectItem>
            {months.map((month) => (
              <SelectItem key={month.value} value={month.value}>
                {month.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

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
          <SelectTrigger className="w-[160px]" aria-label="Filter by envelope">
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
          <SelectTrigger className="w-[150px]" aria-label="Filter by account">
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

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={onReset}>
            <XIcon className="size-3.5" />
            Clear
          </Button>
        )}
      </div>
    </div>
  );
}
