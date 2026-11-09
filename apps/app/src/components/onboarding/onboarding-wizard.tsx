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
import { AnimatePresence, motion } from 'motion/react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { api } from '@/lib/api';
import {
  getActiveHouseholdId,
  getStoredUser,
  setDemoMode,
  setOnboardingCompleted,
} from '@/lib/auth-client';

interface PresetEnvelope {
  id: string;
  name: string;
  targetAmount: number;
  category: string;
}

const defaultPresets: PresetEnvelope[] = [
  { id: '1', name: 'Groceries', targetAmount: 8000, category: 'Food' },
  { id: '2', name: 'Housing & Rent', targetAmount: 20000, category: 'Housing' },
  { id: '3', name: 'Utilities & Bills', targetAmount: 4000, category: 'Bills' },
  {
    id: '4',
    name: 'Transportation & Fuel',
    targetAmount: 3000,
    category: 'Transport',
  },
  {
    id: '5',
    name: 'Dining Out & Leisure',
    targetAmount: 3000,
    category: 'Lifestyle',
  },
  {
    id: '6',
    name: 'Emergency & Savings',
    targetAmount: 5000,
    category: 'Savings',
  },
];

const currencies = [
  { symbol: '₹', code: 'INR', name: 'Indian Rupee' },
  { symbol: '$', code: 'USD', name: 'US Dollar' },
  { symbol: '€', code: 'EUR', name: 'Euro' },
  { symbol: '£', code: 'GBP', name: 'British Pound' },
];

async function syncOnboardingAccount(
  householdId: string,
  accountName: string,
  accountType: 'CHECKING' | 'SAVINGS' | 'CASH',
  balance: number,
) {
  await api.post(`/api/households/${householdId}/accounts`, {
    name: accountName,
    type: accountType,
    openingBalanceInPaise: Math.round(balance * 100),
    isDefault: true,
  });
}

async function syncOnboardingEnvelopes(
  householdId: string,
  envelopes: PresetEnvelope[],
) {
  const setRes = await api.post<{ id: string }>(
    `/api/households/${householdId}/envelope-sets`,
    { name: 'Monthly Budget' },
  );
  const setId = setRes?.id;
  if (!setId) {
    throw new Error('The budget server did not return an envelope set.');
  }

  await Promise.all(
    envelopes.map((env) =>
      api.post(`/api/envelope-sets/${setId}/envelopes`, {
        name: env.name,
        initialAmountInPaise: Math.round(env.targetAmount * 100),
      }),
    ),
  );
}

export function OnboardingWizard() {
  const router = useRouter();
  const user = getStoredUser();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Step 1: Household & Currency
  const [householdName, setHouseholdName] = useState(
    user?.name ? `${user.name}'s Household` : 'My Household',
  );
  const [selectedCurrency, setSelectedCurrency] = useState('₹');
  const [monthlyIncome, setMonthlyIncome] = useState('50000');

  // Step 2: First Money Account
  const [accountName, setAccountName] = useState('Primary Checking');
  const [accountType, setAccountType] = useState<
    'CHECKING' | 'SAVINGS' | 'CASH'
  >('CHECKING');
  const [openingBalance, setOpeningBalance] = useState('35000');

  // Step 3: Envelopes
  const [envelopes, setEnvelopes] = useState<PresetEnvelope[]>(defaultPresets);
  const [newEnvelopeName, setNewEnvelopeName] = useState('');
  const [newEnvelopeAmount, setNewEnvelopeAmount] = useState('2000');

  const totalBudgeted = useMemo(
    () =>
      envelopes.reduce((acc, env) => acc + (Number(env.targetAmount) || 0), 0),
    [envelopes],
  );

  const numOpeningBalance = Number(openingBalance) || 0;
  const unallocatedAmount = numOpeningBalance - totalBudgeted;

  function handleAddEnvelope() {
    if (!newEnvelopeName.trim()) return;
    setEnvelopes((prev) => [
      ...prev,
      {
        id: `env-${Date.now()}`,
        name: newEnvelopeName.trim(),
        targetAmount: Number(newEnvelopeAmount) || 0,
        category: 'Custom',
      },
    ]);
    setNewEnvelopeName('');
    setNewEnvelopeAmount('2000');
  }

  function handleRemoveEnvelope(id: string) {
    setEnvelopes((prev) => prev.filter((e) => e.id !== id));
  }

  function handleUpdateAmount(id: string, amount: number) {
    setEnvelopes((prev) =>
      prev.map((e) => (e.id === id ? { ...e, targetAmount: amount } : e)),
    );
  }

  async function handleFinish() {
    const householdId = getActiveHouseholdId();
    if (!householdId) {
      toast.add({
        title: 'Not connected to the budget server',
        description:
          'Sign in with email and password so your setup can be saved.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await api.patch(`/api/households/${householdId}`, {
        name: householdName.trim(),
      });
      await syncOnboardingAccount(
        householdId,
        accountName,
        accountType,
        numOpeningBalance,
      );
      await syncOnboardingEnvelopes(householdId, envelopes);

      setOnboardingCompleted(true);
      setDemoMode(false);

      toast.add({
        title: 'Setup Complete!',
        description:
          'Your account and envelopes are ready. Welcome to BudgetCap!',
      });

      router.push('/budget');
      router.refresh();
    } catch (err) {
      console.error('Onboarding submission failed:', err);
      toast.add({
        title: 'Setup could not be saved',
        description:
          err instanceof Error
            ? err.message
            : 'The budget server rejected the setup. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="w-full max-w-2xl mx-auto py-8 px-4">
      {/* Progress header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-3">
          {[
            { num: 1, label: 'Profile' },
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
                      ? 'bg-primary/20 text-primary ring-2 ring-primary ring-offset-2 ring-offset-background'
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
      <Card className="shadow-xl shadow-black/5 dark:shadow-black/30 border-border">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
            >
              <CardHeader>
                <div className="size-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-2">
                  <Home className="size-5" />
                </div>
                <CardTitle className="text-xl">
                  Welcome! Let’s personalize your budget
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Give your household a name and pick your primary working
                  currency.
                </p>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="householdName">Household Name</Label>
                  <Input
                    id="householdName"
                    value={householdName}
                    onChange={(e) => setHouseholdName(e.target.value)}
                    placeholder="e.g. Majee Family Budget"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Primary Currency</Label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {currencies.map((curr) => (
                      <button
                        type="button"
                        key={curr.code}
                        onClick={() => setSelectedCurrency(curr.symbol)}
                        className={cn(
                          'flex flex-col items-center justify-center p-3 rounded-lg border text-sm font-medium transition-all',
                          selectedCurrency === curr.symbol
                            ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary'
                            : 'border-border bg-card hover:bg-muted/50 text-foreground',
                        )}
                      >
                        <span className="text-xl font-bold">{curr.symbol}</span>
                        <span className="text-xs text-muted-foreground mt-1">
                          {curr.code}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="monthlyIncome">
                    Estimated Monthly Income
                  </Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-muted-foreground text-sm font-semibold">
                      {selectedCurrency}
                    </span>
                    <Input
                      id="monthlyIncome"
                      type="number"
                      value={monthlyIncome}
                      onChange={(e) => setMonthlyIncome(e.target.value)}
                      className="pl-8"
                      placeholder="50000"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    This helps calculate envelope allocations for the zero-based
                    budget.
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
              <CardHeader>
                <div className="size-10 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 mb-2">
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
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="accountName">Account Name</Label>
                  <Input
                    id="accountName"
                    value={accountName}
                    onChange={(e) => setAccountName(e.target.value)}
                    placeholder="e.g. HDFC Salary Checking"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Account Type</Label>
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
                        onClick={() =>
                          setAccountType(
                            item.type as 'CHECKING' | 'SAVINGS' | 'CASH',
                          )
                        }
                        className={cn(
                          'flex flex-col items-center justify-center p-3 rounded-lg border text-center transition-all',
                          accountType === item.type
                            ? 'border-primary bg-primary/10 text-primary ring-1 ring-primary'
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
                </div>

                <div className="space-y-2">
                  <Label htmlFor="openingBalance">
                    Current Available Balance
                  </Label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 text-muted-foreground text-sm font-semibold">
                      {selectedCurrency}
                    </span>
                    <Input
                      id="openingBalance"
                      type="number"
                      value={openingBalance}
                      onChange={(e) => setOpeningBalance(e.target.value)}
                      className="pl-8"
                      placeholder="35000"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    This initial balance will be available to fill your
                    envelopes in Step 3.
                  </p>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => setStep(1)}>
                  Back
                </Button>
                <Button
                  onClick={() => setStep(3)}
                  disabled={!accountName.trim() || !openingBalance}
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
              <CardHeader>
                <div className="size-10 rounded-xl bg-violet-500/10 flex items-center justify-center text-violet-500 mb-2">
                  <FolderOpen className="size-5" />
                </div>
                <CardTitle className="text-xl">Set up your envelopes</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Goodbudget organizes your spending into envelopes. Adjust
                  target amounts to fit your monthly expenses.
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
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
                          {selectedCurrency}
                        </span>
                        <Input
                          type="number"
                          value={env.targetAmount || ''}
                          onChange={(e) =>
                            handleUpdateAmount(env.id, Number(e.target.value))
                          }
                          className="h-8 pl-6 text-sm text-right font-medium"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveEnvelope(env.id)}
                        className="text-muted-foreground hover:text-destructive p-1 rounded transition-colors"
                        title="Remove envelope"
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
                      value={newEnvelopeName}
                      onChange={(e) => setNewEnvelopeName(e.target.value)}
                      placeholder="e.g. Subscriptions, Travel"
                      className="h-9 text-sm"
                    />
                    <div className="relative w-28 shrink-0">
                      <span className="absolute left-2.5 top-2 text-xs font-semibold text-muted-foreground">
                        {selectedCurrency}
                      </span>
                      <Input
                        type="number"
                        value={newEnvelopeAmount}
                        onChange={(e) => setNewEnvelopeAmount(e.target.value)}
                        placeholder="1000"
                        className="h-9 pl-6 text-sm"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={handleAddEnvelope}
                      className="h-9 gap-1"
                    >
                      <Plus className="size-3.5" /> Add
                    </Button>
                  </div>
                </div>

                {/* Budget meter */}
                <div className="p-3 rounded-lg bg-muted/50 flex items-center justify-between text-sm">
                  <span className="font-medium text-muted-foreground">
                    Total Budgeted:
                  </span>
                  <span className="font-bold text-foreground">
                    {selectedCurrency}
                    {totalBudgeted.toLocaleString()}
                  </span>
                </div>
              </CardContent>
              <CardFooter className="flex justify-between pt-4">
                <Button variant="outline" onClick={() => setStep(2)}>
                  Back
                </Button>
                <Button
                  onClick={() => setStep(4)}
                  disabled={envelopes.length === 0}
                  className="gap-2"
                >
                  Review Allocation <ArrowRight className="size-4" />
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
              <CardHeader>
                <div className="size-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 mb-2">
                  <CheckCircle2 className="size-5" />
                </div>
                <CardTitle className="text-xl">
                  Ready to launch your budget
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Review your initial financial setup before entering BudgetCap.
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg border bg-card">
                    <span className="text-xs text-muted-foreground block">
                      Primary Account
                    </span>
                    <span className="text-sm font-semibold">{accountName}</span>
                    <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold block mt-1">
                      {selectedCurrency}
                      {numOpeningBalance.toLocaleString()}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg border bg-card">
                    <span className="text-xs text-muted-foreground block">
                      Active Envelopes
                    </span>
                    <span className="text-sm font-semibold">
                      {envelopes.length} Envelopes
                    </span>
                    <span className="text-xs text-primary font-bold block mt-1">
                      {selectedCurrency}
                      {totalBudgeted.toLocaleString()} Total
                    </span>
                  </div>
                </div>

                <div
                  className={cn(
                    'p-4 rounded-xl border flex items-center justify-between',
                    unallocatedAmount >= 0
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-950 dark:text-emerald-200'
                      : 'bg-amber-500/10 border-amber-500/20 text-amber-950 dark:text-amber-200',
                  )}
                >
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider block">
                      {unallocatedAmount >= 0
                        ? 'Unallocated Buffer'
                        : 'Budget Exceeds Initial Balance'}
                    </span>
                    <p className="text-xs opacity-80 mt-0.5">
                      {unallocatedAmount >= 0
                        ? 'Remaining cash unassigned to envelopes (safe reserve).'
                        : 'Your monthly budget targets exceed your starting balance.'}
                    </p>
                  </div>
                  <span className="text-lg font-bold">
                    {selectedCurrency}
                    {Math.abs(unallocatedAmount).toLocaleString()}
                  </span>
                </div>

                <div className="text-xs text-muted-foreground p-3 rounded-lg bg-muted/40 space-y-1">
                  <p className="font-semibold text-foreground">
                    Goodbudget Zero-Based Rule:
                  </p>
                  <p>
                    Every expense you log will subtract directly from its
                    designated envelope. When an envelope reaches zero, you
                    pause spending in that category.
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
                  className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      Setting Up…
                    </>
                  ) : (
                    <>
                      <Check className="size-4" />
                      Complete Setup & Launch Dashboard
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
