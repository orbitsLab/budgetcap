'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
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
  ArrowRight,
  Check,
  CheckCircle2,
  Coins,
  CreditCard,
  FolderOpen,
  Home,
  Loader2,
  Plus,
  Trash2,
  Wallet,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useActiveHouseholdId } from '@/hooks/use-active-household';
import {
  useCreateEnvelope,
  useCreateEnvelopeSet,
  useFillAllAllocations,
} from '@/hooks/use-budget';
import { useHousehold } from '@/hooks/use-household';
import {
  useCreateServerAccount,
  useServerAccounts,
} from '@/hooks/use-server-accounts';
import { api } from '@/lib/api';
import { getStoredUser, setOnboardingCompleted } from '@/lib/auth-client';
import {
  type Currency,
  currencies,
  currencySymbol,
  DEFAULT_CURRENCY,
  formatCurrency,
  setCurrency,
  toMinor,
} from '@/lib/currency';
import { queryKeys } from '@/lib/query-keys';

/** Server records created so far, so a retry after a failure skips them. */
interface CreatedRecords {
  householdRenamed?: boolean;
  accountId?: string;
  envelopeSetId?: string;
  envelopeIds?: string[];
  allocated?: boolean;
}

interface PresetEnvelope {
  id: string;
  name: string;
  /** Typed amount in whole currency units, kept as text so partial decimals like `12.` survive. */
  targetAmount: string;
  category: string;
}

/** Starter envelopes with a sensible monthly amount, in whole units, per currency. */
const presetEnvelopes: {
  id: string;
  name: string;
  category: string;
  amounts: Record<Currency, string>;
}[] = [
  {
    id: '1',
    name: 'Groceries',
    category: 'Food',
    amounts: { INR: '8000', USD: '600', EUR: '500', GBP: '450' },
  },
  {
    id: '2',
    name: 'Housing & Rent',
    category: 'Housing',
    amounts: { INR: '20000', USD: '1500', EUR: '1200', GBP: '1100' },
  },
  {
    id: '3',
    name: 'Utilities & Bills',
    category: 'Bills',
    amounts: { INR: '4000', USD: '250', EUR: '200', GBP: '200' },
  },
  {
    id: '4',
    name: 'Transportation & Fuel',
    category: 'Transport',
    amounts: { INR: '3000', USD: '200', EUR: '150', GBP: '150' },
  },
  {
    id: '5',
    name: 'Dining Out & Leisure',
    category: 'Lifestyle',
    amounts: { INR: '3000', USD: '200', EUR: '150', GBP: '150' },
  },
  {
    id: '6',
    name: 'Emergency & Savings',
    category: 'Savings',
    amounts: { INR: '5000', USD: '400', EUR: '300', GBP: '300' },
  },
];

/** Default amount for a custom envelope and the balance hint, per currency. */
const starterAmounts: Record<Currency, { envelope: string; balance: string }> =
  {
    INR: { envelope: '2000', balance: '35000' },
    USD: { envelope: '100', balance: '3500' },
    EUR: { envelope: '100', balance: '3000' },
    GBP: { envelope: '100', balance: '2800' },
  };

/** The starter envelopes with their amounts in one currency. */
function presetsFor(currency: Currency): PresetEnvelope[] {
  return presetEnvelopes.map(({ amounts, ...preset }) => ({
    ...preset,
    targetAmount: amounts[currency],
  }));
}

export function OnboardingWizard() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const householdId = useActiveHouseholdId();
  const accountsQuery = useServerAccounts();
  const householdQuery = useHousehold();
  const createAccount = useCreateServerAccount();
  const createEnvelopeSet = useCreateEnvelopeSet();
  const createEnvelope = useCreateEnvelope();
  const fillAllocations = useFillAllAllocations();
  const created = useRef<CreatedRecords>({});

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Step 1: Household
  const [householdName, setHouseholdName] = useState('');
  const householdNameEdited = useRef(false);
  const [pickedCurrency, setPickedCurrency] =
    useState<Currency>(DEFAULT_CURRENCY);
  // A currency saved on an earlier attempt is locked and cannot be re-picked.
  const savedCurrency = householdQuery.data?.currency ?? null;
  const currency = savedCurrency ?? pickedCurrency;

  // Set during render so every amount in the wizard shows the chosen currency.
  setCurrency(currency);

  // Step 2: First Money Account
  const [accountName, setAccountName] = useState('Primary Checking');
  const [accountType, setAccountType] = useState<
    'CHECKING' | 'SAVINGS' | 'CASH'
  >('CHECKING');
  const [openingBalance, setOpeningBalance] = useState('');

  // Step 3: Envelopes
  const [envelopes, setEnvelopes] = useState<PresetEnvelope[]>(() =>
    presetsFor(DEFAULT_CURRENCY),
  );
  const [newEnvelopeName, setNewEnvelopeName] = useState('');
  const [newEnvelopeAmount, setNewEnvelopeAmount] = useState(
    starterAmounts[DEFAULT_CURRENCY].envelope,
  );

  const hasAccounts = (accountsQuery.data?.length ?? 0) > 0;

  // A household that already has accounts has finished setup.
  useEffect(() => {
    if (hasAccounts && !isSubmitting) router.replace('/app/dashboard');
  }, [hasAccounts, isSubmitting, router]);

  // Prefill the household name chosen at registration, falling back to the user's name.
  useEffect(() => {
    if (householdNameEdited.current || householdQuery.isPending) return;
    const user = getStoredUser();
    setHouseholdName(
      householdQuery.data?.name ??
        (user?.name ? `${user.name}'s Household` : 'My Household'),
    );
  }, [householdQuery.data, householdQuery.isPending]);

  const totalBudgeted = useMemo(
    () =>
      envelopes.reduce(
        (acc, env) => acc + (Number.parseFloat(env.targetAmount) || 0),
        0,
      ),
    [envelopes],
  );

  const numOpeningBalance = Number(openingBalance) || 0;
  const unallocatedAmount = numOpeningBalance - totalBudgeted;

  const newNameTaken = envelopes.some(
    (env) =>
      env.name.trim().toLowerCase() === newEnvelopeName.trim().toLowerCase(),
  );
  const hasDuplicateNames =
    new Set(envelopes.map((env) => env.name.trim().toLowerCase())).size <
    envelopes.length;

  function handleAddEnvelope() {
    if (!newEnvelopeName.trim() || newNameTaken) return;
    setEnvelopes((prev) => [
      ...prev,
      {
        id: `env-${Date.now()}`,
        name: newEnvelopeName.trim(),
        targetAmount: newEnvelopeAmount,
        category: 'Custom',
      },
    ]);
    setNewEnvelopeName('');
    setNewEnvelopeAmount(starterAmounts[currency].envelope);
  }

  /**
   * Picks the currency and moves the starter amounts to it. Custom envelopes
   * keep the amounts the user typed.
   */
  function handleCurrencyChange(next: Currency) {
    setPickedCurrency(next);
    setNewEnvelopeAmount(starterAmounts[next].envelope);
    setEnvelopes((prev) =>
      prev.map((env) => {
        const preset = presetEnvelopes.find((item) => item.id === env.id);
        return preset ? { ...env, targetAmount: preset.amounts[next] } : env;
      }),
    );
  }

  function handleRemoveEnvelope(id: string) {
    setEnvelopes((prev) => prev.filter((e) => e.id !== id));
  }

  function handleUpdateAmount(id: string, amount: string) {
    setEnvelopes((prev) =>
      prev.map((e) => (e.id === id ? { ...e, targetAmount: amount } : e)),
    );
  }

  async function handleFinish() {
    if (!householdId) {
      toast.add({
        title: 'Not connected to the budget server',
        description:
          'Sign in with email and password so your setup can be saved.',
      });
      return;
    }

    const done = created.current;
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    setIsSubmitting(true);
    try {
      if (!done.householdRenamed) {
        await api.patch(`/api/households/${householdId}`, {
          name: householdName.trim(),
          currency,
        });
        // The dashboard reads the currency from the cached household.
        await queryClient.invalidateQueries({
          queryKey: queryKeys.households.all(),
        });
        done.householdRenamed = true;
      }

      // The opening balance can be budgeted in the month the account is added.
      if (!done.accountId) {
        const account = await createAccount.mutateAsync({
          name: accountName.trim(),
          type: accountType,
          openingBalanceMinor: toMinor(numOpeningBalance),
        });
        done.accountId = account.id;
      }

      if (!done.envelopeSetId) {
        const set = await createEnvelopeSet.mutateAsync({
          householdId,
          name: 'Monthly Budget',
        });
        done.envelopeSetId = set.id;
      }
      const envelopeIds = done.envelopeIds ?? [];
      done.envelopeIds = envelopeIds;
      // Resume after any envelopes created by a failed attempt.
      for (let index = envelopeIds.length; index < envelopes.length; index++) {
        const record = await createEnvelope.mutateAsync({
          envelopeSetId: done.envelopeSetId,
          name: envelopes[index].name,
          initialAmountMinor: toMinor(envelopes[index].targetAmount) || 0,
        });
        envelopeIds.push(record.id);
      }

      if (!done.allocated && done.envelopeIds.length > 0) {
        await fillAllocations.mutateAsync({
          householdId,
          envelopeIds: done.envelopeIds,
          month,
          year,
          mode: 'set',
        });
      }
      done.allocated = true;

      setOnboardingCompleted(true);

      toast.add({
        title: 'Setup complete',
        description: 'Your account and envelopes are ready.',
      });

      router.push('/app/dashboard');
      router.refresh();
    } catch (err) {
      toast.add({
        title: 'Setup could not be saved',
        description:
          err instanceof Error
            ? `${err.message} Your progress is kept; try again.`
            : 'The budget server rejected the setup. Please try again.',
      });
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-2xl mx-auto py-8 px-4">
      {/* Progress header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-3">
          {[
            { num: 1, label: 'Household' },
            { num: 2, label: 'Account' },
            { num: 3, label: 'Envelopes' },
            { num: 4, label: 'Review' },
          ].map((s) => (
            <div key={s.num} className="flex items-center gap-2">
              <div
                className={cn(
                  'flex size-8 items-center justify-center rounded-full text-xs font-semibold transition-colors',
                  step > s.num
                    ? 'bg-primary text-primary-foreground'
                    : step === s.num
                      ? 'bg-primary/20 text-accent-foreground ring-2 ring-primary ring-offset-2 ring-offset-background'
                      : 'bg-muted text-muted-foreground',
                )}
              >
                {step > s.num ? <Check className="size-4" /> : s.num}
              </div>
              <span
                className={cn(
                  'text-xs font-medium hidden sm:inline',
                  step >= s.num ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                {s.label}
              </span>
            </div>
          ))}
        </div>
        <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-primary"
            initial={{ width: '25%' }}
            animate={{ width: `${(step / 4) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>

      {/* Step card container */}
      <Card>
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <CardHeader className="pb-4">
                <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center text-accent-foreground mb-2">
                  <Home className="size-5" />
                </div>
                <CardTitle className="text-xl">Name your household</CardTitle>
                <p className="text-sm text-muted-foreground">
                  The household is the shared space for accounts and envelopes.
                </p>
              </CardHeader>
              <CardContent className="space-y-5 pb-4">
                <div className="space-y-2">
                  <Label htmlFor="householdName">Household name</Label>
                  <Input
                    id="householdName"
                    value={householdName}
                    onChange={(e) => {
                      householdNameEdited.current = true;
                      setHouseholdName(e.target.value);
                    }}
                    placeholder="Sharma Family…"
                    autoComplete="organization"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="householdCurrency">Currency</Label>
                  <Select
                    value={currency}
                    items={currencies}
                    disabled={savedCurrency !== null}
                    onValueChange={(value) => {
                      if (value) handleCurrencyChange(value as Currency);
                    }}
                  >
                    <SelectTrigger id="householdCurrency" className="w-full">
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
                  <p className="text-xs text-muted-foreground">
                    Every amount in this household uses it. You can&apos;t
                    change it later.
                  </p>
                </div>
              </CardContent>
              <CardFooter className="flex justify-end pt-4">
                <Button
                  onClick={() => setStep(2)}
                  disabled={!householdName.trim()}
                  className="gap-2"
                >
                  Continue <ArrowRight className="size-4" />
                </Button>
              </CardFooter>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <CardHeader className="pb-4">
                <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-accent-foreground">
                  <Wallet className="size-5" />
                </div>
                <CardTitle className="text-xl">
                  Add your first money account
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Where is your money stored? Add your main bank account or cash
                  wallet.
                </p>
              </CardHeader>
              <CardContent className="space-y-5 pb-4">
                <div className="space-y-2">
                  <Label htmlFor="accountName">Account name</Label>
                  <Input
                    id="accountName"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder="e.g. HDFC Salary Checking"
                  />
                </div>

                <fieldset className="space-y-2">
                  <legend className="mb-2 text-sm leading-none font-medium">
                    Account type
                  </legend>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      {
                        type: 'CHECKING',
                        label: 'Checking',
                        icon: CreditCard,
                        desc: 'Everyday spend',
                      },
                      {
                        type: 'SAVINGS',
                        label: 'Savings',
                        icon: Coins,
                        desc: 'Emergency/reserve',
                      },
                      {
                        type: 'CASH',
                        label: 'Cash',
                        icon: Wallet,
                        desc: 'Physical cash',
                      },
                    ].map((item) => (
                      <button
                        type="button"
                        key={item.type}
                        aria-pressed={accountType === item.type}
                        onClick={() =>
                          setAccountType(
                            item.type as 'CHECKING' | 'SAVINGS' | 'CASH',
                          )
                        }
                        className={cn(
                          'flex flex-col items-center justify-center rounded-lg border p-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                          accountType === item.type
                            ? 'border-primary bg-primary/10 text-accent-foreground ring-1 ring-primary'
                            : 'border-border bg-card hover:bg-muted/50 text-foreground',
                        )}
                      >
                        <item.icon className="size-5 mb-1" />
                        <span className="text-sm font-semibold">
                          {item.label}
                        </span>
                        <span className="text-[10px] text-muted-foreground mt-0.5">
                          {item.desc}
                        </span>
                      </button>
                    ))}
                  </div>
                </fieldset>

                <div className="space-y-2">
                  <Label htmlFor="openingBalance">Current balance</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-muted-foreground text-sm font-semibold">
                      {currencySymbol()}
                    </span>
                    <NumberInput
                      id="openingBalance"
                      value={openingBalance}
                      onChange={(e) => setOpeningBalance(e.target.value)}
                      className="pl-8"
                      placeholder={starterAmounts[currency].balance}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    What the account holds today. You can budget it into
                    envelopes this month; it is not counted as income.
                  </p>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button
                  onClick={() => setStep(3)}
                  disabled={!accountName.trim() || !openingBalance.trim()}
                  className="gap-2"
                >
                  Continue <ArrowRight className="size-4" />
                </Button>
              </CardFooter>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <CardHeader className="pb-4">
                <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-accent-foreground">
                  <FolderOpen className="size-5" />
                </div>
                <CardTitle className="text-xl">Set up your envelopes</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Envelopes split the budget into categories. Adjust the default
                  fill amount for each one.
                </p>
              </CardHeader>
              <CardContent className="space-y-4 pb-4">
                {/* Envelope list */}
                <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                  {envelopes.map((env) => (
                    <div
                      key={env.id}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-lg border bg-muted/30"
                    >
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-semibold truncate block">
                          {env.name}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          {env.category}
                        </span>
                      </div>
                      <div className="relative w-32 shrink-0">
                        <span className="absolute left-2.5 top-2 text-xs font-semibold text-muted-foreground">
                          {currencySymbol()}
                        </span>
                        <NumberInput
                          aria-label={`${env.name} target amount`}
                          value={env.targetAmount}
                          onChange={(e) =>
                            handleUpdateAmount(env.id, e.target.value)
                          }
                          className="h-8 pl-6 text-sm text-right font-medium"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveEnvelope(env.id)}
                        className="text-muted-foreground hover:text-destructive p-1 rounded transition-colors"
                        title="Remove envelope"
                        aria-label={`Remove ${env.name}`}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add custom envelope */}
                <div className="pt-2 border-t">
                  <span className="text-xs font-medium text-muted-foreground mb-2 block">
                    Add custom envelope
                  </span>
                  <div className="flex gap-2">
                    <Input
                      aria-label="New envelope name"
                      value={newEnvelopeName}
                      onChange={(e) => setNewEnvelopeName(e.target.value)}
                      placeholder="e.g. Subscriptions, Travel"
                      className="h-9 text-sm"
                    />
                    <div className="relative w-28 shrink-0">
                      <span className="absolute left-2.5 top-2 text-xs font-semibold text-muted-foreground">
                        {currencySymbol()}
                      </span>
                      <NumberInput
                        aria-label="New envelope amount"
                        value={newEnvelopeAmount}
                        onChange={(e) => setNewEnvelopeAmount(e.target.value)}
                        placeholder={starterAmounts[currency].envelope}
                        className="h-9 pl-6 text-sm"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={handleAddEnvelope}
                      disabled={!newEnvelopeName.trim() || newNameTaken}
                      className="h-9 gap-1"
                    >
                      <Plus className="size-3.5" /> Add
                    </Button>
                  </div>
                  {newNameTaken && (
                    <p
                      className="mt-1.5 text-xs text-destructive"
                      aria-live="polite"
                    >
                      An envelope with this name is already in the list.
                    </p>
                  )}
                </div>

                <BudgetMeter
                  budgeted={totalBudgeted}
                  balance={numOpeningBalance}
                />
              </CardContent>
              <CardFooter className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => setStep(2)}>
                  Back
                </Button>
                <Button
                  onClick={() => setStep(4)}
                  disabled={envelopes.length === 0 || hasDuplicateNames}
                  className="gap-2"
                >
                  Review allocation <ArrowRight className="size-4" />
                </Button>
              </CardFooter>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step-4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <CardHeader className="pb-4">
                <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-accent-foreground">
                  <CheckCircle2 className="size-5" />
                </div>
                <CardTitle className="text-xl">Ready to start</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Review the household setup before opening the dashboard.
                </p>
              </CardHeader>
              <CardContent className="space-y-4 pb-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-muted/40">
                    <span className="text-xs text-muted-foreground block">
                      Primary account
                    </span>
                    <span className="text-sm font-semibold">{accountName}</span>
                    <span className="mt-1 block text-xs font-medium tabular-nums text-muted-foreground">
                      {formatCurrency(toMinor(numOpeningBalance))}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-muted/40">
                    <span className="text-xs text-muted-foreground block">
                      Envelopes
                    </span>
                    <span className="text-sm font-semibold">
                      {envelopes.length} envelopes
                    </span>
                    <span className="mt-1 block text-xs font-medium tabular-nums text-muted-foreground">
                      {formatCurrency(toMinor(totalBudgeted))} total
                    </span>
                  </div>
                </div>

                <div
                  className={cn(
                    'p-4 rounded-xl border flex items-center justify-between',
                    unallocatedAmount >= 0
                      ? 'bg-muted/40'
                      : 'bg-destructive/10 border-destructive/20',
                  )}
                >
                  <div>
                    <span className="block text-sm font-semibold">
                      {unallocatedAmount >= 0
                        ? 'Left to budget'
                        : 'Over-allocated'}
                    </span>
                    <p className="text-xs opacity-80 mt-0.5">
                      {unallocatedAmount >= 0
                        ? 'Starting balance not yet assigned to an envelope.'
                        : 'Envelope amounts exceed your starting balance.'}
                    </p>
                  </div>
                  <span className="text-lg font-semibold tabular-nums">
                    {formatCurrency(toMinor(Math.abs(unallocatedAmount)))}
                  </span>
                </div>

                <div className="text-xs text-muted-foreground p-3 rounded-lg bg-muted/40 space-y-1">
                  <p className="font-semibold text-foreground">Envelope rule</p>
                  <p>
                    Every expense subtracts from its envelope. When an envelope
                    reaches zero, that category is out of money until you
                    allocate more.
                  </p>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between pt-4">
                <Button
                  variant="outline"
                  onClick={() => setStep(3)}
                  disabled={isSubmitting}
                >
                  Back
                </Button>
                <Button
                  onClick={handleFinish}
                  disabled={isSubmitting}
                  className="gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Setting up…
                    </>
                  ) : (
                    <>
                      <Check className="size-4" />
                      Open dashboard
                    </>
                  )}
                </Button>
              </CardFooter>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </div>
  );
}

/**
 * Total budgeted against the starting balance, in whole currency units. Turns red with a
 * hint when the envelopes add up to more than the balance.
 */
function BudgetMeter({
  budgeted,
  balance,
}: {
  budgeted: number;
  balance: number;
}) {
  const over = budgeted - balance;

  return (
    <div
      className={cn(
        'space-y-1 rounded-lg p-3 text-sm',
        over > 0 ? 'bg-destructive/10 text-destructive' : 'bg-muted/50',
      )}
    >
      <div className="flex items-center justify-between">
        <span
          className={cn('font-medium', over <= 0 && 'text-muted-foreground')}
        >
          Total budgeted
        </span>
        <span className="font-bold tabular-nums">
          {formatCurrency(toMinor(budgeted))}
          <span className="font-normal opacity-80">
            {' '}
            of {formatCurrency(toMinor(balance))}
          </span>
        </span>
      </div>
      {over > 0 && (
        <p className="text-xs" aria-live="polite">
          {formatCurrency(toMinor(over))} more than your starting balance. Lower
          some amounts, or budget the rest when income arrives.
        </p>
      )}
    </div>
  );
}
