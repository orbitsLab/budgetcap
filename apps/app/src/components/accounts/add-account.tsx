'use client';

import { Button } from '@budgetcap/ui/components/button';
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
import { toast } from '@budgetcap/ui/components/toast';
import { PlusIcon } from '@budgetcap/ui/icons';
import { useState } from 'react';
import {
  type ServerAccount,
  useCreateServerAccount,
  useUpdateServerAccount,
} from '@/hooks/use-server-accounts';
import { accountTypes } from '@/lib/account-types';
import { currencySymbol, fromMinor, toMinor } from '@/lib/currency';

/** Header button and dialog that add an account. */
export function AddAccount() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <PlusIcon className="size-4" />
        Add account
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add account</DialogTitle>
            <DialogDescription>
              Accounts hold the money your household spends from.
            </DialogDescription>
          </DialogHeader>
          {/* Mounted only while open so the form starts fresh each time. */}
          {open && <AccountForm onDone={() => setOpen(false)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * Account details form. In a dialog it has Cancel and Add or Save; `inline`
 * shows only Save, for a page that keeps the form open.
 */
export function AccountForm({
  account,
  onDone,
  inline = false,
}: {
  account?: ServerAccount;
  onDone?: () => void;
  inline?: boolean;
}) {
  const [name, setName] = useState(account?.name ?? '');
  const [type, setType] = useState<ServerAccount['type']>(
    account?.type ?? 'CHECKING',
  );
  const [openingBalance, setOpeningBalance] = useState(
    account ? fromMinor(account.openingBalanceMinor) : '0',
  );
  const createAccount = useCreateServerAccount();
  const updateAccount = useUpdateServerAccount();
  const isPending = createAccount.isPending || updateAccount.isPending;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const openingBalanceMinor = toMinor(openingBalance);

    if (!name.trim() || Number.isNaN(openingBalanceMinor)) {
      toast.add({
        title: 'Check the account details',
        description: 'Enter a name and a valid opening balance.',
      });
      return;
    }

    const payload = { name: name.trim(), type, openingBalanceMinor };
    const callbacks = {
      onSuccess: () => {
        toast.add({ title: account ? 'Account updated' : 'Account added' });
        onDone?.();
      },
      onError: (error: Error) => {
        toast.add({
          title: account ? 'Could not update account' : 'Could not add account',
          description: error.message || 'Please try again.',
        });
      },
    };

    if (account) {
      updateAccount.mutate({ id: account.id, ...payload }, callbacks);
    } else {
      createAccount.mutate(payload, callbacks);
    }
  }

  const submit = (
    <Button type="submit" disabled={isPending}>
      {isPending
        ? account
          ? 'Saving…'
          : 'Adding…'
        : account
          ? 'Save changes'
          : 'Add account'}
    </Button>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-2">
        <Label htmlFor="account-name">Name</Label>
        <Input
          id="account-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Household checking"
          autoComplete="off"
          required
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="account-type">Type</Label>
        <Select
          value={type}
          items={accountTypes}
          onValueChange={(value) => {
            if (value) setType(value as ServerAccount['type']);
          }}
        >
          <SelectTrigger id="account-type" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {accountTypes.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="opening-balance">
          Opening balance ({currencySymbol()})
        </Label>
        <NumberInput
          id="opening-balance"
          value={openingBalance}
          onChange={(e) => setOpeningBalance(e.target.value)}
          allowNegative
          aria-describedby="opening-balance-hint"
          required
        />
        <p id="opening-balance-hint" className="text-xs text-muted-foreground">
          What the account held when you added it. Use a minus sign if it is
          overdrawn.{' '}
          {!account &&
            'You can budget it into envelopes this month; it is not counted as income.'}
        </p>
      </div>

      {inline ? (
        <div className="flex justify-end">{submit}</div>
      ) : (
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          {submit}
        </DialogFooter>
      )}
    </form>
  );
}
