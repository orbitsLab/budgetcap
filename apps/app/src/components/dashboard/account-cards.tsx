'use client';

import { Button } from '@budgetcap/ui/components/button';
import { Card, CardContent } from '@budgetcap/ui/components/card';
import { Input } from '@budgetcap/ui/components/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@budgetcap/ui/components/select';
import {
  BitcoinIcon,
  ChartLineIcon,
  CheckCircle2Icon,
  CreditCardIcon,
  EuroIcon,
  LoaderCircleIcon,
  NfcIcon,
  PlusIcon,
  TrendingUpIcon,
  XIcon,
} from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { AnimatePresence, motion } from '@budgetcap/ui/motion';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useServerAccounts } from '@/hooks/use-server-accounts';
import { isDemoMode } from '@/lib/auth-client';
import { accountCards, walletBalance } from '@/lib/seed';

type AddState = 'idle' | 'form' | 'adding' | 'success';

const initialCards = [
  {
    ...accountCards[0],
    style: 'bg-muted text-foreground',
    icon: <EuroIcon className="size-5 opacity-30" />,
    chipColor: 'bg-foreground/10',
    last4: '4589',
  },
  {
    ...accountCards[1],
    style: 'bg-primary text-primary-foreground',
    icon: <BitcoinIcon className="size-5 opacity-30" />,
    chipColor: 'bg-primary-foreground/20',
    last4: '7321',
  },
  {
    ...accountCards[2],
    style: 'bg-card text-card-foreground ring-1 ring-border',
    icon: <ChartLineIcon className="size-5 opacity-30" />,
    chipColor: 'bg-foreground/10',
    last4: '9012',
  },
];

const newCardOptions = [
  {
    value: 'savings',
    label: 'Savings Account',
    currency: '$',
    style: 'bg-emerald-600 text-white',
    icon: <TrendingUpIcon className="size-5 opacity-30" />,
    chipColor: 'bg-white/20',
  },
  {
    value: 'business',
    label: 'Business Account',
    currency: '$',
    style: 'bg-violet-600 text-white',
    icon: <CreditCardIcon className="size-5 opacity-30" />,
    chipColor: 'bg-white/20',
  },
  {
    value: 'travel',
    label: 'Travel Card',
    currency: '€',
    style: 'bg-amber-600 text-white',
    icon: <EuroIcon className="size-5 opacity-30" />,
    chipColor: 'bg-white/20',
  },
];

export function AccountCards() {
  const isDemo = isDemoMode();
  const { data: serverAccounts } = useServerAccounts();

  const realCards = useMemo(() => {
    if (!serverAccounts || serverAccounts.length === 0) return [];
    return serverAccounts.map((sa) => ({
      id: sa.id,
      label: sa.name,
      balance: (sa.balanceInPaise / 100).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
      }),
      currency: '₹',
      variant: 'default' as const,
      style:
        sa.type === 'CHECKING'
          ? 'bg-primary text-primary-foreground'
          : sa.type === 'SAVINGS'
            ? 'bg-emerald-600 text-white'
            : 'bg-muted text-foreground ring-1 ring-border',
      icon: <CreditCardIcon className="size-5 opacity-30" />,
      chipColor: 'bg-white/20',
      last4: sa.id.slice(-4),
    }));
  }, [serverAccounts]);

  const [cards, setCards] = useState<typeof initialCards>(() =>
    isDemo ? initialCards : [],
  );
  const [order, setOrder] = useState<number[]>(() =>
    isDemo ? initialCards.map((_, i) => i) : [],
  );

  useEffect(() => {
    if (!isDemo) {
      setCards(realCards);
      setOrder(realCards.map((_, i) => i));
    }
  }, [isDemo, realCards]);

  const totalRealBalance = useMemo(() => {
    if (!serverAccounts) return 0;
    return serverAccounts.reduce((acc, a) => acc + a.balanceInPaise, 0) / 100;
  }, [serverAccounts]);

  const [addState, setAddState] = useState<AddState>('idle');
  const [newCardType, setNewCardType] = useState('savings');
  const [newCardName, setNewCardName] = useState('');

  const cycle = useCallback(() => {
    setOrder((prev) => {
      const next = [...prev];
      const front = next[next.length - 1];
      if (front === undefined) return prev;
      next.pop();
      next.unshift(front);
      return next;
    });
  }, []);

  useEffect(() => {
    if (addState !== 'idle') return;
    const id = setInterval(cycle, 2000);
    return () => clearInterval(id);
  }, [cycle, addState]);

  const handleAdd = () => {
    setAddState('adding');
    setTimeout(() => {
      const option = newCardOptions.find((o) => o.value === newCardType);
      if (!option) return;
      const newCard = {
        id: String(cards.length + 1),
        label: newCardName || option.label,
        balance: '0',
        currency: option.currency,
        variant: 'default' as const,
        style: option.style,
        icon: option.icon,
        chipColor: option.chipColor,
        last4: String(Math.floor(1000 + Math.random() * 9000)),
      };
      setCards((prev) => [...prev, newCard]);
      setOrder((prev) => [...prev, prev.length]);
      setAddState('success');
      setTimeout(() => {
        setAddState('idle');
        setNewCardName('');
      }, 1500);
    }, 1200);
  };

  return (
    <Card>
      <CardContent className="flex flex-col gap-5 pt-6">
        <AnimatePresence mode="wait">
          {addState === 'idle' ? (
            cards.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-8 text-center">
                <CreditCardIcon className="size-8 text-muted-foreground/50 mb-2" />
                <p className="text-sm font-semibold">No accounts linked</p>
                <p className="text-xs text-muted-foreground mb-3">
                  Add your checking or savings account
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  render={<Link href="/accounts" />}
                >
                  Add Account
                </Button>
              </div>
            ) : (
              <motion.div
                key="cards"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                {/* Stacked cards */}
                <div className="relative h-[200px]">
                  {order.map((cardIndex, stackPos) => {
                    const c = cards[cardIndex];
                    if (!c) return null;
                    const isFront = stackPos === order.length - 1;
                    const maxOffset = 48 / Math.max(order.length - 1, 1);
                    return (
                      <motion.button
                        key={c.id}
                        onClick={cycle}
                        layout
                        animate={{
                          y: stackPos * Math.min(maxOffset, 16),
                          scale:
                            1 -
                            (order.length - 1 - stackPos) *
                              (0.12 / Math.max(order.length - 1, 1)),
                          zIndex: stackPos,
                        }}
                        transition={{
                          type: 'spring',
                          stiffness: 400,
                          damping: 28,
                        }}
                        className={cn(
                          'absolute inset-x-0 flex h-[152px] cursor-pointer flex-col justify-between rounded-2xl px-5 py-4',
                          c.style,
                          isFront ? 'shadow-xl' : 'shadow-md',
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-semibold tracking-wide">
                            {c.label}
                          </span>
                          {c.icon}
                        </div>
                        <div className="flex items-center gap-2">
                          <div
                            className={cn('h-7 w-10 rounded-md', c.chipColor)}
                          />
                          <NfcIcon className="size-4 opacity-20" />
                        </div>
                        <div className="flex items-end justify-between">
                          <span className="font-mono text-[10px] tracking-widest opacity-40">
                            **** {c.last4}
                          </span>
                          <p className="text-xl font-bold tabular-nums tracking-tight">
                            {c.currency === 'BTC'
                              ? `${c.balance} ${c.currency}`
                              : `${c.currency}${c.balance}`}
                          </p>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            )
          ) : (
            <motion.div
              key="add-flow"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex h-[200px] flex-col"
            >
              {addState === 'success' ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-2">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 20 }}
                  >
                    <CheckCircle2Icon className="size-10 text-emerald-500" />
                  </motion.div>
                  <p className="text-sm font-semibold">Card added!</p>
                  <p className="text-xs text-muted-foreground">
                    {newCardName ||
                      newCardOptions.find((o) => o.value === newCardType)
                        ?.label}
                  </p>
                </div>
              ) : addState === 'adding' ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3">
                  <LoaderCircleIcon className="size-8 animate-spin text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Creating card...
                  </p>
                </div>
              ) : (
                <div className="flex flex-1 flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Add New Card</p>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      onClick={() => setAddState('idle')}
                    >
                      <XIcon className="size-4" />
                    </Button>
                  </div>
                  <Select
                    value={newCardType}
                    onValueChange={(v) => v && setNewCardType(v)}
                  >
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {newCardOptions.map((o) => (
                        <SelectItem key={o.value} value={o.value}>
                          {o.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="Card name (optional)"
                    value={newCardName}
                    onChange={(e) => setNewCardName(e.target.value)}
                    className="h-9 text-xs"
                  />
                  <Button className="h-9 gap-2 text-xs" onClick={handleAdd}>
                    <PlusIcon className="size-3.5" />
                    Create Card
                  </Button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Card count + add */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <CreditCardIcon className="size-3.5" />
            <span>{cards.length} cards</span>
          </div>
          <Button
            variant="outline"
            size="icon"
            className="size-7 rounded-full"
            onClick={() => addState === 'idle' && setAddState('form')}
          >
            <PlusIcon className="size-3.5" />
          </Button>
        </div>

        {/* Wallet balance */}
        <div className="space-y-1.5 border-t pt-5">
          <p className="text-xs font-medium text-muted-foreground">
            Total Account Balance
          </p>
          <p className="text-3xl font-bold tabular-nums tracking-tight">
            {!isDemo
              ? `₹${totalRealBalance.toLocaleString('en-IN', {
                  minimumFractionDigits: 2,
                })}`
              : `$${walletBalance.amount.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                })}`}
          </p>
          <div className="flex items-center gap-1.5 text-sm font-medium text-emerald-600 dark:text-emerald-400">
            <TrendingUpIcon className="size-4" />
            <span>
              {!isDemo
                ? 'Live balance'
                : `+${walletBalance.changePercent}% this month`}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
