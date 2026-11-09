'use client';

import { cn } from '@budgetcap/ui/lib/utils';
import { useMemo, useState } from 'react';
import { AccountCard } from '@/components/accounts/account-grid';
import { AccountSummary } from '@/components/accounts/account-summary';
import { AddAccount } from '@/components/accounts/add-account';
import { EmptyState } from '@/components/empty-state';
import {
  useCreateServerAccount,
  useServerAccounts,
} from '@/hooks/use-server-accounts';
import { isDemoMode } from '@/lib/auth-client';
import { type BankAccount, bankAccounts } from '@/lib/seed';

const filterTabs = [
  { value: 'all', label: 'All' },
  { value: 'checking', label: 'Checking' },
  { value: 'savings', label: 'Savings' },
  { value: 'crypto', label: 'Crypto' },
  { value: 'investment', label: 'Investment' },
] as const;

type AccountType = (typeof filterTabs)[number]['value'];

export function AccountsPageClient() {
  const isDemo = isDemoMode();
  const [selectedType, setSelectedType] = useState<AccountType>('all');
  const [localAccounts, setAccounts] = useState<BankAccount[]>(() =>
    isDemo ? bankAccounts : [],
  );

  const { data: serverAccounts } = useServerAccounts();
  const createAccountMutation = useCreateServerAccount();

  const accounts = useMemo<BankAccount[]>(() => {
    if (serverAccounts && serverAccounts.length > 0) {
      return serverAccounts.map((sa) => {
        const typeKey =
          sa.type.toLowerCase() === 'cash'
            ? 'checking'
            : (sa.type.toLowerCase() as BankAccount['type']);
        return {
          id: sa.id,
          name: sa.name,
          type: typeKey,
          institution: sa.name,
          institutionLogo: '/logos/chase-com.png',
          accountNumber: `****${sa.id.slice(-4)}`,
          balance: sa.balanceInPaise / 100,
          currency: '₹',
          change: 0,
          changePercent: 0,
          lastActivity: 'Active',
          color:
            sa.type === 'CHECKING'
              ? 'bg-blue-500'
              : sa.type === 'SAVINGS'
                ? 'bg-emerald-500'
                : 'bg-violet-500',
        };
      });
    }
    return isDemo
      ? localAccounts.length > 0
        ? localAccounts
        : bankAccounts
      : localAccounts;
  }, [serverAccounts, localAccounts, isDemo]);

  const filtered = useMemo(
    () =>
      selectedType === 'all'
        ? accounts
        : accounts.filter((a) => a.type === selectedType),
    [accounts, selectedType],
  );

  function handleAddAccount(account: BankAccount) {
    setAccounts((prev) => [...prev, account]);

    // Persist to server if active
    createAccountMutation.mutate({
      name: account.name,
      type: account.type === 'savings' ? 'SAVINGS' : 'CHECKING',
      openingBalanceInPaise: Math.round((account.balance || 0) * 100),
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Summary row */}
      <AccountSummary accounts={accounts} />

      {/* Filter tabs */}
      <div className="flex flex-wrap gap-1.5">
        {filterTabs.map((tab) => (
          <button
            type="button"
            key={tab.value}
            onClick={() => setSelectedType(tab.value)}
            className={cn(
              'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors',
              selectedType === tab.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Account grid + add card */}
      {filtered.length === 0 ? (
        <EmptyState
          variant="filter"
          title="No accounts in this category"
          description="You don't have any accounts of this type yet. Try a different filter or link a new account."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((account, i) => (
            <AccountCard key={account.id} account={account} index={i} />
          ))}
          <AddAccount onAdd={handleAddAccount} />
        </div>
      )}
    </div>
  );
}
