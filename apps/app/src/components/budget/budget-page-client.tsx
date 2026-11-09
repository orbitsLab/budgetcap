'use client';

import { Badge } from '@budgetcap/ui/components/badge';
import { Button } from '@budgetcap/ui/components/button';
import { Card } from '@budgetcap/ui/components/card';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@budgetcap/ui/components/drawer';
import { Input } from '@budgetcap/ui/components/input';
import { Label } from '@budgetcap/ui/components/label';
import { Progress } from '@budgetcap/ui/components/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@budgetcap/ui/components/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@budgetcap/ui/components/table';
import { Textarea } from '@budgetcap/ui/components/textarea';
import { toast } from '@budgetcap/ui/components/toast';
import {
  ChevronDownIcon,
  ChevronRightIcon,
  CoinsIcon,
  LayoutGridIcon,
  ListIcon,
  PlusIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  WalletIcon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { AnimatePresence, motion } from '@budgetcap/ui/motion';
import { useEffect, useState } from 'react';
import { EmptyState } from '@/components/empty-state';
import { useCreateEnvelope } from '@/hooks/use-budget';
import {
  useServerBudget,
  useServerBudgetSummary,
  useUpdateAllocation,
} from '@/hooks/use-server-budget';
import { isDemoMode } from '@/lib/auth-client';
import type { EnvelopeColor, EnvelopeIcon } from '@/lib/seed';
import {
  colorMap,
  colorOptions,
  iconMap,
  iconOptions,
} from '../envelopes/envelope-utils';

// ── Types ───────────────────────────────────────────────────────────────────

export type EnvelopeBudgetItem = {
  id: string;
  name: string;
  groupId: string;
  groupName: string;
  groupEmoji: string;
  icon: EnvelopeIcon;
  color: EnvelopeColor;
  allocated: number;
  spent: number;
  notes?: string;
};

export type EnvelopeGroupBudgetItem = {
  id: string;
  name: string;
  emoji: string;
  color: EnvelopeColor;
  envelopes: EnvelopeBudgetItem[];
};

export type ViewType = 'table' | 'grid';

// ── Initial Seed Data ────────────────────────────────────────────────────────

const initialGroups: EnvelopeGroupBudgetItem[] = [
  {
    id: 'grp-living',
    name: 'Living & Housing',
    emoji: '🏠',
    color: 'blue',
    envelopes: [
      {
        id: 'env-rent',
        name: 'Rent & Mortgage',
        groupId: 'grp-living',
        groupName: 'Living & Housing',
        groupEmoji: '🏠',
        icon: 'home',
        color: 'blue',
        allocated: 1200,
        spent: 1200,
        notes: 'Monthly fixed housing cost',
      },
      {
        id: 'env-utilities',
        name: 'Power & Water',
        groupId: 'grp-living',
        groupName: 'Living & Housing',
        groupEmoji: '🏠',
        icon: 'zap',
        color: 'cyan',
        allocated: 250,
        spent: 210,
        notes: 'Electric, gas, water bills',
      },
      {
        id: 'env-groceries',
        name: 'Groceries & Supplies',
        groupId: 'grp-living',
        groupName: 'Living & Housing',
        groupEmoji: '🏠',
        icon: 'utensils',
        color: 'orange',
        allocated: 550,
        spent: 490,
        notes: 'Food groceries and home items',
      },
      {
        id: 'env-transport',
        name: 'Fuel & Commute',
        groupId: 'grp-living',
        groupName: 'Living & Housing',
        groupEmoji: '🏠',
        icon: 'car',
        color: 'indigo',
        allocated: 300,
        spent: 275,
        notes: 'Gasoline, parking, tolls',
      },
    ],
  },
  {
    id: 'grp-lifestyle',
    name: 'Personal & Lifestyle',
    emoji: '🛍️',
    color: 'rose',
    envelopes: [
      {
        id: 'env-shopping',
        name: 'Apparel & Shopping',
        groupId: 'grp-lifestyle',
        groupName: 'Personal & Lifestyle',
        groupEmoji: '🛍️',
        icon: 'shopping-bag',
        color: 'rose',
        allocated: 400,
        spent: 420,
        notes: 'Clothes, shoes, personal care',
      },
      {
        id: 'env-dining',
        name: 'Dining Out & Cafes',
        groupId: 'grp-lifestyle',
        groupName: 'Personal & Lifestyle',
        groupEmoji: '🛍️',
        icon: 'coffee',
        color: 'amber',
        allocated: 250,
        spent: 180,
        notes: 'Restaurants and daily coffee',
      },
      {
        id: 'env-entertainment',
        name: 'Entertainment & Gaming',
        groupId: 'grp-lifestyle',
        groupName: 'Personal & Lifestyle',
        groupEmoji: '🛍️',
        icon: 'gamepad',
        color: 'violet',
        allocated: 200,
        spent: 140,
        notes: 'Movies, streaming, hobbies',
      },
    ],
  },
  {
    id: 'grp-savings',
    name: 'Goals & Investments',
    emoji: '💸',
    color: 'emerald',
    envelopes: [
      {
        id: 'env-emergency',
        name: 'Emergency Fund',
        groupId: 'grp-savings',
        groupName: 'Goals & Investments',
        groupEmoji: '💸',
        icon: 'piggy-bank',
        color: 'emerald',
        allocated: 600,
        spent: 0,
        notes: 'High yield savings transfer',
      },
      {
        id: 'env-travel',
        name: 'Vacation Reserve',
        groupId: 'grp-savings',
        groupName: 'Goals & Investments',
        groupEmoji: '💸',
        icon: 'plane',
        color: 'cyan',
        allocated: 450,
        spent: 0,
        notes: 'Summer holiday fund',
      },
    ],
  },
];

// ── Formatter ────────────────────────────────────────────────────────────────

const formatCurrency = (val: number, symbol = '₹') => {
  return `${symbol}${val.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

// ── Glassmorphism To Budget Hero Banner ────────────────────────────────────────

function ToBudgetHeroCard({
  totalIncome,
  totalAllocated,
  totalSpent,
  currencySymbol,
}: {
  totalIncome: number;
  totalAllocated: number;
  totalSpent: number;
  currencySymbol: string;
}) {
  const toBudget = totalIncome - totalAllocated;
  const pctAllocated =
    totalIncome > 0
      ? Math.min(Math.round((totalAllocated / totalIncome) * 100), 100)
      : 0;
  const isFullyAllocated = toBudget <= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="relative overflow-hidden rounded-3xl border bg-gradient-to-br from-card via-card to-emerald-500/5 p-6 shadow-sm"
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Left Side: Wallet Icon + To Budget Main Stat */}
        <div className="flex items-center gap-4">
          <div className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shadow-xs ring-1 ring-emerald-500/20">
            <WalletIcon className="size-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Ready To Budget
              </span>
              <Badge
                variant="outline"
                className={cn(
                  'text-[10px] px-2 py-0.5 font-medium',
                  isFullyAllocated
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400',
                )}
              >
                {isFullyAllocated ? 'Fully Allocated' : 'Unallocated Surplus'}
              </Badge>
            </div>
            <h2 className="mt-1 text-3xl font-extrabold tabular-nums tracking-tight text-emerald-600 dark:text-emerald-400">
              {formatCurrency(Math.max(toBudget, 0), currencySymbol)}
            </h2>
          </div>
        </div>

        {/* Right Side: Key Financial Totals Strip */}
        <div className="grid grid-cols-3 gap-4 rounded-2xl border bg-card/60 p-4 backdrop-blur-md">
          <div>
            <p className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <TrendingUpIcon className="size-3 text-emerald-500" /> Income
            </p>
            <p className="mt-0.5 text-base font-bold tabular-nums text-foreground">
              {formatCurrency(totalIncome, currencySymbol)}
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <CoinsIcon className="size-3 text-blue-500" /> Allocated
            </p>
            <p className="mt-0.5 text-base font-bold tabular-nums text-foreground">
              {formatCurrency(totalAllocated, currencySymbol)}
            </p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <TrendingDownIcon className="size-3 text-rose-500" /> Spent
            </p>
            <p className="mt-0.5 text-base font-bold tabular-nums text-foreground">
              {formatCurrency(totalSpent, currencySymbol)}
            </p>
          </div>
        </div>
      </div>

      {/* Progress Bar & Status */}
      <div className="mt-6 space-y-2 border-t pt-4">
        <div className="flex items-center justify-between text-xs font-semibold">
          <span className="text-muted-foreground">
            Budget Allocation Progress
          </span>
          <span className="tabular-nums text-foreground">
            {pctAllocated}% Allocated
          </span>
        </div>
        <Progress
          value={pctAllocated}
          className="h-2.5 rounded-full [&_[data-slot=progress-indicator]]:bg-emerald-500"
        />
      </div>
    </motion.div>
  );
}

// ── Interactive Table Envelope Row Component ──────────────────────────────────

function EnvelopeAllocationRow({
  env,
  currencySymbol,
  onUpdateAllocation,
}: {
  env: EnvelopeBudgetItem;
  currencySymbol: string;
  onUpdateAllocation: (envId: string, newAmount: number) => void;
}) {
  const [inputValue, setInputValue] = useState('');
  const available = env.allocated - env.spent;
  const cfg = colorMap[env.color];
  const isOver = env.spent > env.allocated && env.allocated > 0;
  const spentPct =
    env.allocated > 0 ? Math.round((env.spent / env.allocated) * 100) : 0;

  const handleAdd = () => {
    const amount = Number.parseFloat(inputValue);
    if (Number.isNaN(amount) || amount <= 0) return;
    onUpdateAllocation(env.id, env.allocated + amount);
    setInputValue('');
  };

  const handleSet = () => {
    const amount = Number.parseFloat(inputValue);
    if (Number.isNaN(amount) || amount < 0) return;
    onUpdateAllocation(env.id, amount);
    setInputValue('');
  };

  return (
    <TableRow className="hover:bg-muted/30 transition-colors">
      {/* Envelope Identity & Spending Progress Bar */}
      <TableCell className="py-3 font-medium text-xs">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-xl transition-all shadow-2xs',
              cfg.bg,
              cfg.text,
            )}
          >
            {iconMap[env.icon]}
          </div>
          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm leading-tight text-foreground truncate">
                {env.name}
              </span>
              {isOver && (
                <Badge
                  variant="outline"
                  className="border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-[10px] px-1.5 py-0"
                >
                  Over
                </Badge>
              )}
            </div>

            {/* Visual Spending Progress Gauge */}
            <div className="mt-1 w-full max-w-xs space-y-1.5">
              <Progress
                value={Math.min(spentPct, 100)}
                className={cn(
                  'h-2.5 rounded-full',
                  spentPct > 100
                    ? '[&_[data-slot=progress-indicator]]:bg-rose-500'
                    : spentPct > 85
                      ? '[&_[data-slot=progress-indicator]]:bg-amber-500'
                      : '[&_[data-slot=progress-indicator]]:bg-emerald-500',
                )}
              />
              <p className="text-[11px] font-medium text-muted-foreground flex items-center justify-between">
                <span>{spentPct}% spent</span>
                <span>
                  {formatCurrency(env.spent, currencySymbol)} of{' '}
                  {formatCurrency(env.allocated, currencySymbol)}
                </span>
              </p>
            </div>
          </div>
        </div>
      </TableCell>

      {/* Quick Allocation Input Group */}
      <TableCell className="py-3">
        <div className="flex items-center gap-1.5 max-w-[220px]">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAdd}
            className="h-8 text-xs px-2 font-medium border-muted-foreground/20 hover:border-primary"
          >
            Add
          </Button>
          <div className="relative flex-1">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground select-none">
              {currencySymbol}
            </span>
            <Input
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="h-8 pl-6 text-xs text-right font-mono tabular-nums focus-visible:ring-1"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSet();
              }}
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleSet}
            className="h-8 text-xs px-2 font-medium"
          >
            Set
          </Button>
        </div>
      </TableCell>

      {/* Spent Column */}
      <TableCell className="py-3 text-xs font-semibold tabular-nums text-foreground">
        {formatCurrency(env.spent, currencySymbol)}
      </TableCell>

      {/* Available Balance Column */}
      <TableCell
        className={cn(
          'py-3 text-xs font-bold tabular-nums',
          available < 0
            ? 'text-rose-600 dark:text-rose-400'
            : available === 0
              ? 'text-muted-foreground'
              : 'text-emerald-600 dark:text-emerald-400',
        )}
      >
        {formatCurrency(available, currencySymbol)}
      </TableCell>
    </TableRow>
  );
}

// ── Interactive Grid Envelope Card Component ──────────────────────────────────

function EnvelopeGridCard({
  env,
  currencySymbol,
  onUpdateAllocation,
}: {
  env: EnvelopeBudgetItem;
  currencySymbol: string;
  onUpdateAllocation: (envId: string, newAmount: number) => void;
}) {
  const [inputValue, setInputValue] = useState('');
  const available = env.allocated - env.spent;
  const cfg = colorMap[env.color];
  const spentPct =
    env.allocated > 0 ? Math.round((env.spent / env.allocated) * 100) : 0;
  const isOver = env.spent > env.allocated && env.allocated > 0;

  const handleAdd = () => {
    const amount = Number.parseFloat(inputValue);
    if (Number.isNaN(amount) || amount <= 0) return;
    onUpdateAllocation(env.id, env.allocated + amount);
    setInputValue('');
  };

  const handleSet = () => {
    const amount = Number.parseFloat(inputValue);
    if (Number.isNaN(amount) || amount < 0) return;
    onUpdateAllocation(env.id, amount);
    setInputValue('');
  };

  return (
    <Card className="group relative overflow-hidden rounded-2xl border bg-card p-5 shadow-xs transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
      <div className="space-y-4">
        {/* Header: Icon, Name & Status Pill */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'flex size-11 shrink-0 items-center justify-center rounded-2xl transition-transform group-hover:scale-105 shadow-2xs',
                cfg.bg,
                cfg.text,
              )}
            >
              <span className="scale-110">{iconMap[env.icon]}</span>
            </div>
            <div>
              <h4 className="font-bold text-sm text-foreground leading-tight">
                {env.name}
              </h4>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {env.notes || env.groupName}
              </p>
            </div>
          </div>

          <Badge
            variant="outline"
            className={cn(
              'text-[10px] px-2 py-0.5 font-semibold shrink-0',
              isOver
                ? 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400'
                : spentPct > 85
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
            )}
          >
            {isOver ? 'Over Limit' : spentPct > 85 ? 'Near Limit' : 'On Track'}
          </Badge>
        </div>

        {/* Visual Progress Gauge */}
        <div className="space-y-1.5 rounded-xl bg-muted/20 p-3 border border-border/50">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground font-medium">
              Spending Pace
            </span>
            <span className="font-bold tabular-nums text-foreground">
              {spentPct}%
            </span>
          </div>
          <Progress
            value={Math.min(spentPct, 100)}
            className={cn(
              'h-2.5 rounded-full',
              spentPct > 100
                ? '[&_[data-slot=progress-indicator]]:bg-rose-500'
                : spentPct > 85
                  ? '[&_[data-slot=progress-indicator]]:bg-amber-500'
                  : '[&_[data-slot=progress-indicator]]:bg-emerald-500',
            )}
          />
          <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-0.5">
            <span>Spent: {formatCurrency(env.spent, currencySymbol)}</span>
            <span>Limit: {formatCurrency(env.allocated, currencySymbol)}</span>
          </div>
        </div>

        {/* Key Metrics Grid: Spent & Available */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="rounded-xl border bg-background/50 p-2.5">
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
              Allocated
            </p>
            <p className="mt-0.5 font-bold text-sm tabular-nums text-foreground">
              {formatCurrency(env.allocated, currencySymbol)}
            </p>
          </div>
          <div className="rounded-xl border bg-background/50 p-2.5">
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
              Available
            </p>
            <p
              className={cn(
                'mt-0.5 font-bold text-sm tabular-nums',
                available < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : available === 0
                    ? 'text-muted-foreground'
                    : 'text-emerald-600 dark:text-emerald-400',
              )}
            >
              {formatCurrency(available, currencySymbol)}
            </p>
          </div>
        </div>

        {/* Quick Allocation Controls */}
        <div className="flex items-center gap-2 pt-1 border-t">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAdd}
            className="h-8 text-xs font-semibold px-3 border-muted-foreground/20 hover:border-primary shrink-0"
          >
            + Add
          </Button>
          <div className="relative flex-1">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground select-none">
              {currencySymbol}
            </span>
            <Input
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              className="h-8 pl-6 text-xs text-right font-mono tabular-nums focus-visible:ring-1"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSet();
              }}
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleSet}
            className="h-8 text-xs font-semibold px-3 shrink-0"
          >
            Set
          </Button>
        </div>
      </div>
    </Card>
  );
}

// ── Collapsible Envelope Group Section ────────────────────────────────────────

function EnvelopeGroupSection({
  group,
  currencySymbol,
  viewType,
  onUpdateAllocation,
}: {
  group: EnvelopeGroupBudgetItem;
  currencySymbol: string;
  viewType: ViewType;
  onUpdateAllocation: (envId: string, newAmount: number) => void;
}) {
  const [isOpen, setIsOpen] = useState(true);

  const groupAllocated = group.envelopes.reduce(
    (acc, e) => acc + e.allocated,
    0,
  );
  const groupSpent = group.envelopes.reduce((acc, e) => acc + e.spent, 0);
  const groupAvailable = groupAllocated - groupSpent;

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-2xs">
      {/* Group Header Bar */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full cursor-pointer items-center justify-between border-b bg-muted/20 px-5 py-3.5 transition-colors hover:bg-muted/40 text-left"
      >
        <div className="flex items-center gap-2.5 font-semibold text-sm">
          {isOpen ? (
            <ChevronDownIcon className="size-4 text-muted-foreground transition-transform" />
          ) : (
            <ChevronRightIcon className="size-4 text-muted-foreground transition-transform" />
          )}
          <span className="text-base">{group.emoji}</span>
          <span className="text-foreground">{group.name}</span>
          <Badge
            variant="secondary"
            className="text-[10px] font-normal px-2 py-0"
          >
            {group.envelopes.length} envelopes
          </Badge>
        </div>

        {/* Group Summary Strip */}
        <div className="flex items-center gap-4 text-xs font-medium">
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground">
              Allocated:{' '}
              <strong className="text-foreground font-semibold">
                {formatCurrency(groupAllocated, currencySymbol)}
              </strong>
            </span>
            <span className="text-muted-foreground">
              Spent:{' '}
              <strong className="text-foreground font-semibold">
                {formatCurrency(groupSpent, currencySymbol)}
              </strong>
            </span>
            <span className="text-muted-foreground">
              Available:{' '}
              <strong
                className={cn(
                  'font-bold',
                  groupAvailable < 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400',
                )}
              >
                {formatCurrency(groupAvailable, currencySymbol)}
              </strong>
            </span>
          </div>
        </div>
      </button>

      {/* Content Rendering based on ViewType */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {viewType === 'table' ? (
              <Table>
                <TableHeader className="bg-muted/10">
                  <TableRow className="hover:bg-transparent border-b">
                    <TableHead className="text-xs w-[40%] font-semibold">
                      Envelope & Spending Progress
                    </TableHead>
                    <TableHead className="text-xs w-[30%] font-semibold">
                      Quick Allocate ({currencySymbol})
                    </TableHead>
                    <TableHead className="text-xs w-[15%] font-semibold">
                      Spent
                    </TableHead>
                    <TableHead className="text-xs w-[15%] font-semibold">
                      Available
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {group.envelopes.map((env) => (
                    <EnvelopeAllocationRow
                      key={env.id}
                      env={env}
                      currencySymbol={currencySymbol}
                      onUpdateAllocation={onUpdateAllocation}
                    />
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {group.envelopes.map((env) => (
                  <EnvelopeGridCard
                    key={env.id}
                    env={env}
                    currencySymbol={currencySymbol}
                    onUpdateAllocation={onUpdateAllocation}
                  />
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Add Envelope Drawer ────────────────────────────────────────────────────────

function AddEnvelopeDrawer({
  groups,
  onAddEnvelope,
}: {
  groups: EnvelopeGroupBudgetItem[];
  onAddEnvelope: (newItem: EnvelopeBudgetItem) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [groupId, setGroupId] = useState(groups[0]?.id || '');
  const [allocated, setAllocated] = useState('');
  const [icon, setIcon] = useState<EnvelopeIcon>('home');
  const [color, setColor] = useState<EnvelopeColor>('emerald');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !groupId) return;

    const targetGroup = groups.find((g) => g.id === groupId);

    onAddEnvelope({
      id: `env-${Date.now()}`,
      name: name.trim(),
      groupId,
      groupName: targetGroup?.name || 'General',
      groupEmoji: targetGroup?.emoji || '📁',
      icon,
      color,
      allocated: Number.parseFloat(allocated) || 0,
      spent: 0,
      notes: notes.trim() || undefined,
    });

    setName('');
    setAllocated('');
    setNotes('');
    setOpen(false);
  };

  const cfg = colorMap[color];

  return (
    <Drawer open={open} onOpenChange={setOpen} swipeDirection="right">
      <DrawerTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs font-medium"
          >
            Manage Envelopes
          </Button>
        }
      />
      <DrawerContent className="h-full w-full border-l shadow-2xl sm:max-w-md">
        <DrawerHeader className="border-b px-6 pb-4 pt-6 text-left">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'flex size-12 shrink-0 items-center justify-center rounded-2xl shadow-xs transition-colors',
                cfg.bg,
                cfg.text,
              )}
            >
              <span className="scale-125">{iconMap[icon]}</span>
            </div>
            <div>
              <DrawerTitle className="text-base font-bold">
                Manage Envelopes
              </DrawerTitle>
              <DrawerDescription className="mt-0.5 text-xs text-muted-foreground">
                Create a new envelope category to allocate income into.
              </DrawerDescription>
            </div>
          </div>
        </DrawerHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          <form
            id="add-envelope-form"
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="env-name" className="text-xs">
                Envelope Name <span className="text-rose-500">*</span>
              </Label>
              <Input
                id="env-name"
                placeholder="e.g. Subscriptions & Cloud"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 text-sm"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">
                Group <span className="text-rose-500">*</span>
              </Label>
              <Select
                value={groupId}
                onValueChange={(v) => setGroupId(v || '')}
              >
                <SelectTrigger className="h-9 w-full text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      <span className="flex items-center gap-2">
                        <span>{g.emoji}</span>
                        <span>{g.name}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="env-allocated" className="text-xs">
                Initial Allocation Amount
              </Label>
              <Input
                id="env-allocated"
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={allocated}
                onChange={(e) => setAllocated(e.target.value)}
                className="h-9 text-sm"
              />
            </div>

            <div className="grid w-full grid-cols-2 gap-3">
              <div className="w-full space-y-1.5">
                <Label className="text-xs">Icon</Label>
                <Select
                  value={icon}
                  onValueChange={(v) => setIcon(v as EnvelopeIcon)}
                >
                  <SelectTrigger className="h-9 w-full text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {iconOptions.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        <span className="flex items-center gap-2">
                          {iconMap[o.value]}
                          {o.label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-full space-y-1.5">
                <Label className="text-xs">Color Accent</Label>
                <Select
                  value={color}
                  onValueChange={(v) => setColor(v as EnvelopeColor)}
                >
                  <SelectTrigger className="h-9 w-full text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {colorOptions.map((c) => (
                      <SelectItem key={c} value={c}>
                        <span className="flex items-center gap-2">
                          <span
                            className="size-3 rounded-full"
                            style={{ backgroundColor: colorMap[c].fill }}
                          />
                          {colorMap[c].label}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="env-notes" className="text-xs">
                Notes / Purpose
              </Label>
              <Textarea
                id="env-notes"
                placeholder="Description of planned expenses"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="min-h-[72px] resize-none text-xs"
              />
            </div>
          </form>
        </div>

        <DrawerFooter className="flex-row justify-end gap-2 border-t bg-muted/20 px-6 py-4">
          <DrawerClose
            render={
              <Button type="button" variant="outline" size="sm">
                Cancel
              </Button>
            }
          />
          <Button
            type="submit"
            form="add-envelope-form"
            size="sm"
            className="gap-1.5"
          >
            <PlusIcon className="size-3.5" />
            Create Envelope
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

// ── Main Budget Page Client ──────────────────────────────────────────────────

const MONTH_OPTIONS = [
  { label: 'August 2026', month: 8, year: 2026 },
  { label: 'September 2026', month: 9, year: 2026 },
  { label: 'October 2026', month: 10, year: 2026 },
] as const;

export function BudgetPageClient() {
  const isDemo = isDemoMode();
  const [groups, setGroups] = useState<EnvelopeGroupBudgetItem[]>(() =>
    isDemo ? initialGroups : [],
  );
  const [currencySymbol, setCurrencySymbol] = useState('₹');
  const [selectedMonth, setSelectedMonth] = useState<string>(
    MONTH_OPTIONS[0].label,
  );
  const [viewType, setViewType] = useState<ViewType>('table');

  const period =
    MONTH_OPTIONS.find((option) => option.label === selectedMonth) ??
    MONTH_OPTIONS[0];
  const { month, year } = period;

  // Live NestJS Server Query with Fallback
  const serverBudgetQuery = useServerBudget(month, year);
  const summaryQuery = useServerBudgetSummary(month, year);
  const updateAllocationMutation = useUpdateAllocation();
  const createEnvelopeMutation = useCreateEnvelope();
  const totalIncome = (summaryQuery.data?.totalIncomePaise ?? 0) / 100;

  // Reconcile server data when available
  useEffect(() => {
    if (serverBudgetQuery.data) {
      const mappedGroups: EnvelopeGroupBudgetItem[] =
        serverBudgetQuery.data.map((set) => ({
          id: set.id,
          name: set.name,
          emoji: '📁',
          color: 'blue' as const,
          envelopes: set.envelopes.map((env) => ({
            id: env.id,
            name: env.name,
            groupId: set.id,
            groupName: set.name,
            groupEmoji: '📁',
            icon: 'home' as const,
            color: 'blue' as const,
            allocated: env.allocatedPaise / 100,
            spent: env.spentPaise / 100,
          })),
        }));
      setGroups(mappedGroups);
    }
  }, [serverBudgetQuery.data]);

  // Totals calculations
  const totalAllocated = groups.reduce(
    (acc, grp) =>
      acc + grp.envelopes.reduce((eAcc, env) => eAcc + env.allocated, 0),
    0,
  );
  const totalSpent = groups.reduce(
    (acc, grp) =>
      acc + grp.envelopes.reduce((eAcc, env) => eAcc + env.spent, 0),
    0,
  );

  // Handlers
  const handleUpdateAllocation = (envId: string, newAmount: number) => {
    // Optimistic local update
    setGroups((prevGroups) =>
      prevGroups.map((grp) => ({
        ...grp,
        envelopes: grp.envelopes.map((env) =>
          env.id === envId ? { ...env, allocated: newAmount } : env,
        ),
      })),
    );

    if (isDemo) return;

    // Sync to backend server
    updateAllocationMutation.mutate(
      {
        envelopeId: envId,
        month,
        year,
        amountInPaise: Math.round(newAmount * 100),
      },
      {
        onError: (err) => {
          toast.add({
            title: 'Allocation could not be saved',
            description:
              err instanceof Error ? err.message : 'Please try again.',
          });
        },
      },
    );
  };

  const handleAddEnvelope = async (newItem: EnvelopeBudgetItem) => {
    const addLocally = (id: string) =>
      setGroups((prevGroups) =>
        prevGroups.map((grp) =>
          grp.id === newItem.groupId
            ? { ...grp, envelopes: [...grp.envelopes, { ...newItem, id }] }
            : grp,
        ),
      );

    if (isDemo) {
      addLocally(newItem.id);
      return;
    }

    try {
      const created = await createEnvelopeMutation.mutateAsync({
        envelopeSetId: newItem.groupId,
        name: newItem.name,
        initialAmountInPaise: Math.round(newItem.allocated * 100),
      });

      if (newItem.allocated > 0) {
        await updateAllocationMutation.mutateAsync({
          envelopeId: created.id,
          month,
          year,
          amountInPaise: Math.round(newItem.allocated * 100),
        });
      }

      addLocally(created.id);
    } catch (err) {
      toast.add({
        title: 'Envelope could not be created',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleQuickFillAvailable = async () => {
    const remainingToBudget = totalIncome - totalAllocated;
    if (remainingToBudget <= 0) return;

    const allEnvelopesCount = groups.reduce(
      (acc, g) => acc + g.envelopes.length,
      0,
    );
    if (allEnvelopesCount === 0) return;

    const perEnvAdd =
      Math.floor((remainingToBudget / allEnvelopesCount) * 100) / 100;

    setGroups((prevGroups) =>
      prevGroups.map((grp) => ({
        ...grp,
        envelopes: grp.envelopes.map((env) => ({
          ...env,
          allocated: env.allocated + perEnvAdd,
        })),
      })),
    );

    if (isDemo) return;

    try {
      await Promise.all(
        groups.flatMap((grp) =>
          grp.envelopes.map((env) =>
            updateAllocationMutation.mutateAsync({
              envelopeId: env.id,
              month,
              year,
              amountInPaise: Math.round((env.allocated + perEnvAdd) * 100),
            }),
          ),
        ),
      );
    } catch (err) {
      toast.add({
        title: 'Surplus could not be distributed',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  const handleClearAllAllocations = async () => {
    setGroups((prevGroups) =>
      prevGroups.map((grp) => ({
        ...grp,
        envelopes: grp.envelopes.map((env) => ({
          ...env,
          allocated: 0,
        })),
      })),
    );

    if (isDemo) return;

    try {
      await Promise.all(
        groups.flatMap((grp) =>
          grp.envelopes.map((env) =>
            updateAllocationMutation.mutateAsync({
              envelopeId: env.id,
              month,
              year,
              amountInPaise: 0,
            }),
          ),
        ),
      );
    } catch (err) {
      toast.add({
        title: 'Allocations could not be reset',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar: Title & Global Actions */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Budget & Envelopes
          </h1>
          <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
            <Select
              value={selectedMonth}
              onValueChange={(v) => setSelectedMonth(v || '')}
            >
              <SelectTrigger className="h-7 w-[130px] text-xs border-none bg-transparent font-medium p-0 hover:text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTH_OPTIONS.map((option) => (
                  <SelectItem key={option.label} value={option.label}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Global Toolbar */}
        <div className="flex items-center gap-2">
          {/* View Type Toggle (Grid vs Table) */}
          <div className="flex items-center rounded-lg border bg-muted/40 p-0.5">
            <Button
              type="button"
              variant={viewType === 'table' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-7 px-2 text-xs gap-1"
              onClick={() => setViewType('table')}
              title="Table View"
            >
              <ListIcon className="size-3.5" />
              <span className="hidden sm:inline">Table</span>
            </Button>
            <Button
              type="button"
              variant={viewType === 'grid' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-7 px-2 text-xs gap-1"
              onClick={() => setViewType('grid')}
              title="Grid View"
            >
              <LayoutGridIcon className="size-3.5" />
              <span className="hidden sm:inline">Grid</span>
            </Button>
          </div>

          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-xs font-mono px-2"
            onClick={() =>
              setCurrencySymbol((prev) => (prev === '₹' ? '$' : '₹'))
            }
            title="Toggle currency symbol"
          >
            Currency: {currencySymbol}
          </Button>

          {/* Fill Envelopes Dropdown */}
          <Select
            onValueChange={(val) => {
              if (val === 'fill-even') handleQuickFillAvailable();
              if (val === 'clear-all') handleClearAllAllocations();
            }}
          >
            <SelectTrigger className="h-9 text-xs font-medium gap-1 px-3 w-[150px]">
              <div className="flex items-center gap-1.5">
                <PlusIcon className="size-3.5" />
                <span>Fill Envelopes</span>
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fill-even">Auto-Distribute Surplus</SelectItem>
              <SelectItem value="clear-all">Reset All Allocations</SelectItem>
            </SelectContent>
          </Select>

          {/* Manage Envelopes Drawer */}
          <AddEnvelopeDrawer
            groups={groups}
            onAddEnvelope={handleAddEnvelope}
          />
        </div>
      </div>

      {/* Glassmorphism To Budget Hero Banner */}
      <ToBudgetHeroCard
        totalIncome={totalIncome}
        totalAllocated={totalAllocated}
        totalSpent={totalSpent}
        currencySymbol={currencySymbol}
      />

      {/* Envelope Groups & Allocation Tables/Grid */}
      <div className="space-y-4">
        {groups.length === 0 ? (
          <EmptyState
            variant="budgets"
            title="No envelopes in your budget yet"
            description="Create your first envelope to organize your spending into zero-based categories."
          />
        ) : (
          groups.map((group) => (
            <EnvelopeGroupSection
              key={group.id}
              group={group}
              currencySymbol={currencySymbol}
              viewType={viewType}
              onUpdateAllocation={handleUpdateAllocation}
            />
          ))
        )}
      </div>
    </div>
  );
}
