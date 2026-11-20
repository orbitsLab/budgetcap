'use client';

import { Badge } from '@budgetcap/ui/components/badge';
import { Button } from '@budgetcap/ui/components/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { Input } from '@budgetcap/ui/components/input';
import { Label } from '@budgetcap/ui/components/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@budgetcap/ui/components/select';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { toast } from '@budgetcap/ui/components/toast';
import { UserMinusIcon } from '@budgetcap/ui/icons';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ErrorState } from '@/components/error-state';
import { ListSkeleton } from '@/components/list-skeleton';
import {
  type Household,
  type HouseholdMember,
  useAddHouseholdMember,
  useHousehold,
  useHouseholdMembers,
  useRemoveHouseholdMember,
  useRenameHousehold,
  useSetHouseholdCurrency,
} from '@/hooks/use-household';
import { getStoredUser } from '@/lib/auth-client';
import { type Currency, currencies, DEFAULT_CURRENCY } from '@/lib/currency';
import { errorMessage } from '@/lib/errors';

/**
 * Household name, currency and members. Owners can rename the household, pick
 * a currency once if none is set, and add or remove members; everyone else
 * sees a read-only view.
 */
export function HouseholdSettings() {
  const householdQuery = useHousehold();
  const membersQuery = useHouseholdMembers();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-medium">Household</CardTitle>
        <CardDescription>
          Everyone here shares the same accounts, envelopes and transactions.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {householdQuery.isError || membersQuery.isError ? (
          <ErrorState
            message="The household could not be loaded."
            onRetry={() => {
              householdQuery.refetch();
              membersQuery.refetch();
            }}
          />
        ) : householdQuery.isPending || membersQuery.isPending ? (
          <div className="space-y-5" aria-hidden="true">
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-9 w-full" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-20" />
              <ListSkeleton rows={2} className="rounded-lg border px-3" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-9 w-full" />
            </div>
          </div>
        ) : (
          <HouseholdDetails
            household={householdQuery.data}
            members={membersQuery.data}
          />
        )}
      </CardContent>
    </Card>
  );
}

function HouseholdDetails({
  household,
  members,
}: {
  household: Household;
  members: HouseholdMember[];
}) {
  const isOwner = household.role === 'OWNER';
  const currentUserId = getStoredUser()?.id;
  const renameHousehold = useRenameHousehold();
  const addMember = useAddHouseholdMember();
  const removeMember = useRemoveHouseholdMember();
  const setHouseholdCurrency = useSetHouseholdCurrency();
  const [name, setName] = useState(household.name);
  const [currency, setCurrency] = useState<Currency>(DEFAULT_CURRENCY);
  const [confirmingCurrency, setConfirmingCurrency] = useState(false);
  const currencyLabel = (value: Currency) =>
    currencies.find((option) => option.value === value)?.label ?? value;
  const [email, setEmail] = useState('');
  const [removing, setRemoving] = useState<HouseholdMember | null>(null);

  function handleRename(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed === household.name) return;

    renameHousehold.mutate(
      { householdId: household.id, name: trimmed },
      {
        onSuccess: () => toast.add({ title: 'Household renamed' }),
        onError: (error) =>
          toast.add({
            title: 'Could not rename the household',
            description: errorMessage(error),
          }),
      },
    );
  }

  function handleSetCurrency() {
    setHouseholdCurrency.mutate(
      { householdId: household.id, currency },
      {
        onSuccess: () => {
          toast.add({ title: 'Currency set' });
          setConfirmingCurrency(false);
        },
        onError: (error) =>
          toast.add({
            title: 'Could not set the currency',
            description: errorMessage(error),
          }),
      },
    );
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return;

    addMember.mutate(
      { householdId: household.id, email: trimmed },
      {
        onSuccess: (member) => {
          toast.add({
            title: 'Member added',
            description: `${member.name ?? member.email} can now see this household.`,
          });
          setEmail('');
        },
        onError: (error) =>
          toast.add({
            title: 'Could not add member',
            description: errorMessage(error),
          }),
      },
    );
  }

  return (
    <div className="space-y-6">
      {isOwner && (
        <form onSubmit={handleRename} className="space-y-2">
          <Label htmlFor="household-name">Household name</Label>
          <div className="flex gap-2">
            <Input
              id="household-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="off"
              minLength={2}
              maxLength={100}
            />
            <Button
              type="submit"
              variant="outline"
              className="shrink-0 text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
              disabled={
                renameHousehold.isPending ||
                name.trim().length < 2 ||
                name.trim() === household.name
              }
            >
              {renameHousehold.isPending ? 'Saving…' : 'Rename'}
            </Button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        <h3 className="text-sm font-medium">Currency</h3>
        {household.currency ? (
          <>
            <p className="text-sm">{currencyLabel(household.currency)}</p>
            <p className="text-xs text-muted-foreground">
              Every amount in this household uses it. It can&apos;t be changed.
            </p>
          </>
        ) : isOwner ? (
          <>
            <div className="flex gap-2">
              <Select
                value={currency}
                items={currencies}
                onValueChange={(value) => {
                  if (value) setCurrency(value as Currency);
                }}
              >
                <SelectTrigger aria-label="Currency" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {currencies.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                className="shrink-0 text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
                onClick={() => setConfirmingCurrency(true)}
              >
                Set currency
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              No currency is set yet, so amounts show in{' '}
              {currencyLabel(DEFAULT_CURRENCY)}. Once set, it can&apos;t be
              changed.
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Not set yet. An owner can choose it.
          </p>
        )}
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-medium">
          Members{' '}
          <span className="font-normal text-muted-foreground tabular-nums">
            ({members.length})
          </span>
        </h3>
        <ul className="divide-y rounded-lg border">
          {members.map((member) => {
            const isOwnerOfRecord = member.userId === household.ownerId;
            const isSelf = member.userId === currentUserId;

            return (
              <li
                key={member.userId}
                className="flex items-center justify-between gap-3 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {member.name ?? member.email}
                    {isSelf && (
                      <span className="font-normal text-muted-foreground">
                        {' '}
                        (you)
                      </span>
                    )}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {member.email}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge
                    variant="secondary"
                    className={
                      member.role === 'OWNER'
                        ? 'bg-primary/10 text-accent-foreground'
                        : undefined
                    }
                  >
                    {member.role === 'OWNER' ? 'Owner' : 'Member'}
                  </Badge>
                  {isOwner && !isOwnerOfRecord && !isSelf && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Remove ${member.name ?? member.email}`}
                      onClick={() => setRemoving(member)}
                    >
                      <UserMinusIcon className="size-4" />
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {isOwner && (
        <form onSubmit={handleAdd} className="space-y-2">
          <Label htmlFor="member-email">Add a member</Label>
          <div className="flex gap-2">
            <Input
              id="member-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              autoComplete="off"
              spellCheck={false}
            />
            <Button
              type="submit"
              className="shrink-0"
              disabled={addMember.isPending || !email.trim()}
            >
              {addMember.isPending ? 'Adding…' : 'Add'}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            They need a BudgetCap account first.
          </p>
        </form>
      )}

      <ConfirmDialog
        open={confirmingCurrency}
        onOpenChange={setConfirmingCurrency}
        title={`Use ${currencyLabel(currency)}?`}
        description="Every amount in this household will be recorded in this currency. You can't change it later, and existing amounts are not converted."
        confirmLabel="Set currency"
        isPending={setHouseholdCurrency.isPending}
        onConfirm={handleSetCurrency}
      />

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null);
        }}
        title="Remove member?"
        description={`${removing?.name ?? removing?.email ?? 'This member'} will lose access to this household's accounts and budget.`}
        confirmLabel="Remove member"
        isPending={removeMember.isPending}
        onConfirm={() => {
          if (!removing) return;
          removeMember.mutate(
            { householdId: household.id, userId: removing.userId },
            {
              onSuccess: () => {
                toast.add({ title: 'Member removed' });
                setRemoving(null);
              },
              onError: (error) =>
                toast.add({
                  title: 'Could not remove member',
                  description: errorMessage(error),
                }),
            },
          );
        }}
      />
    </div>
  );
}
