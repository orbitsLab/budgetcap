'use client';

import { ArrowUpRight, Landmark, Layers, TrendingUp } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SelectionFrameProps {
  label: string;
  labelPosition?: 'bottom' | 'top';
  className?: string;
  entranceDelay: number;
  floatDuration: number;
  floatOffset: number;
  children: ReactNode;
}

const CORNER_POSITIONS = [
  '-top-[3.5px] -left-[3.5px]',
  '-top-[3.5px] -right-[3.5px]',
  '-bottom-[3.5px] -left-[3.5px]',
  '-right-[3.5px] -bottom-[3.5px]',
] as const;

function SelectionFrame({
  label,
  labelPosition = 'bottom',
  className,
  entranceDelay,
  floatDuration,
  floatOffset,
  children,
}: SelectionFrameProps) {
  const shouldReduceMotion = Boolean(useReducedMotion());

  return (
    <motion.div
      initial={
        shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.96 }
      }
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        duration: 0.55,
        delay: entranceDelay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={cn('pointer-events-auto absolute', className)}
    >
      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : {
                y: [0, floatOffset, 0],
              }
        }
        transition={
          shouldReduceMotion
            ? undefined
            : {
                duration: floatDuration,
                repeat: Number.POSITIVE_INFINITY,
                ease: 'easeInOut',
              }
        }
      >
        <motion.div
          whileHover={
            shouldReduceMotion
              ? undefined
              : {
                  y: -5,
                  scale: 1.045,
                  transition: {
                    type: 'spring',
                    stiffness: 220,
                    damping: 22,
                    mass: 0.9,
                  },
                }
          }
          className="group relative"
        >
          {/* Crisp light-mode selection-box border + semi-solid frosted glass */}
          <div className="relative border border-[#04784a]/75 bg-white/60 p-3.5 shadow-[0_18px_48px_-16px_rgba(15,23,42,0.12)] backdrop-blur-lg transition-[border-color,background-color,box-shadow] duration-300 ease-out group-hover:border-[#04784a] group-hover:bg-white/75 group-hover:shadow-[0_24px_56px_-16px_rgba(4,120,74,0.18)]">
            {/* Four corner anchor squares centered on the border intersections */}
            {CORNER_POSITIONS.map((positionClass) => (
              <span
                key={positionClass}
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute z-20 size-[6px] border border-[#04784a] bg-white',
                  positionClass,
                )}
              />
            ))}

            {/* Component pill tag matching reference style */}
            <div
              className={cn(
                'pointer-events-none absolute left-2.5 z-10 inline-flex items-center rounded-[4px] bg-[#04784a] px-1.5 py-0.5 font-mono text-[10px] leading-none font-medium tracking-tight text-white shadow-xs',
                labelPosition === 'top' ? '-top-2.5' : '-bottom-2.5',
              )}
            >
              {label}
            </div>

            <div className="pointer-events-none">{children}</div>
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

const ACCOUNTS = [
  { name: 'SBI', tag: 'Savings · INR', balance: '₹1,42,850' },
  { name: 'Household Checking', tag: 'Joint · INR', balance: '₹68,420' },
  { name: 'Credit Card', tag: '2% cashback', balance: '₹18,240' },
];

const CASHFLOW_BARS = [
  { month: 'Jul', inflow: 74, spend: 48 },
  { month: 'Aug', inflow: 82, spend: 54 },
  { month: 'Sep', inflow: 78, spend: 45 },
  { month: 'Oct', inflow: 92, spend: 52 },
];

const ENVELOPES = [
  { name: 'Groceries', spent: '₹14,500', cap: '₹20,000', pct: 73 },
  { name: 'Rent & Utilities', spent: '₹32,000', cap: '₹32,000', pct: 100 },
  { name: 'Travel Reserve', spent: '€620', cap: '€1,200', pct: 52 },
];

export function FloatingFeatureCards() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 mx-auto hidden max-w-[1440px] lg:block"
    >
      {/* Top-Left: Accounts Overview */}
      <SelectionFrame
        label="Accounts / Overview"
        labelPosition="bottom"
        entranceDelay={0.12}
        floatDuration={5.6}
        floatOffset={-8}
        className="top-20 left-5 w-60 xl:top-24 xl:left-10 xl:w-[268px]"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="flex size-5 items-center justify-center rounded-md bg-[#04784a]/15 text-[#04784a]">
              <Landmark className="size-3" />
            </span>
            <span className="text-xs font-semibold tracking-tight text-[#111827]">
              Accounts
            </span>
          </div>
          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#ecfdf5]/90 px-1.5 py-0.5 text-[10px] font-medium text-[#04784a] tabular-nums">
            <ArrowUpRight className="size-2.5" />
            +4.2%
          </span>
        </div>

        <div className="mt-2.5 space-y-1.5">
          {ACCOUNTS.map((account) => (
            <div
              key={account.name}
              className="flex items-center justify-between rounded-md bg-white/65 px-2 py-1.5 text-[11px] ring-1 ring-black/[0.05] backdrop-blur-xs"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-[#111827]">
                  {account.name}
                </p>
                <p className="font-mono text-[9px] text-[#374151]">
                  {account.tag}
                </p>
              </div>
              <span className="font-mono text-[11px] font-semibold text-[#111827] tabular-nums">
                {account.balance}
              </span>
            </div>
          ))}
        </div>
      </SelectionFrame>

      {/* Top-Right: Dashboard Cashflow */}
      <SelectionFrame
        label="Dashboard / Cashflow"
        labelPosition="bottom"
        entranceDelay={0.24}
        floatDuration={6.4}
        floatOffset={-9}
        className="top-20 right-5 w-60 xl:top-24 xl:right-10 xl:w-[268px]"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-medium text-[#374151]">
              Monthly Net Cashflow
            </p>
            <p className="mt-0.5 font-mono text-lg font-semibold tracking-tight text-[#111827] tabular-nums">
              +₹42,500
            </p>
          </div>
          <span className="flex size-6 items-center justify-center rounded-md bg-[#04784a]/15 text-[#04784a]">
            <TrendingUp className="size-3.5" />
          </span>
        </div>

        <div className="mt-3 flex items-end justify-between gap-2.5 px-1 pt-1">
          {CASHFLOW_BARS.map((bar, index) => (
            <div
              key={bar.month}
              className="flex flex-1 flex-col items-center gap-1"
            >
              <div className="flex h-12 w-full items-end justify-center gap-1">
                <motion.div
                  initial={
                    shouldReduceMotion
                      ? { height: `${bar.inflow}%` }
                      : { height: '0%' }
                  }
                  animate={{ height: `${bar.inflow}%` }}
                  transition={{
                    duration: 0.65,
                    delay: 0.35 + index * 0.08,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="w-2.5 rounded-t-[3px] bg-[#04784a]"
                />
                <motion.div
                  initial={
                    shouldReduceMotion
                      ? { height: `${bar.spend}%` }
                      : { height: '0%' }
                  }
                  animate={{ height: `${bar.spend}%` }}
                  transition={{
                    duration: 0.65,
                    delay: 0.4 + index * 0.08,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="w-2.5 rounded-t-[3px] bg-[#111827]/20"
                />
              </div>
              <span className="font-mono text-[9px] text-[#374151]">
                {bar.month}
              </span>
            </div>
          ))}
        </div>
      </SelectionFrame>

      {/* Bottom-Left: Envelope Budgets (positioned above WisprFlowBudget textline) */}
      <SelectionFrame
        label="Envelopes / Monthly"
        labelPosition="top"
        entranceDelay={0.36}
        floatDuration={6.0}
        floatOffset={-7}
        className="bottom-28 left-5 w-64 xl:bottom-32 xl:left-10 xl:w-[276px]"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="flex size-5 items-center justify-center rounded-md bg-[#04784a]/15 text-[#04784a]">
              <Layers className="size-3" />
            </span>
            <span className="text-xs font-semibold tracking-tight text-[#111827]">
              Household Envelopes
            </span>
          </div>
          <span className="font-mono text-[10px] font-medium text-[#04784a] tabular-nums">
            3 active
          </span>
        </div>

        <div className="mt-2.5 space-y-2">
          {ENVELOPES.map((env, index) => (
            <div key={env.name} className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-[#111827]">{env.name}</span>
                <span className="font-mono text-[10px] text-[#374151] tabular-nums">
                  {env.spent}{' '}
                  <span className="text-[#4b5563]">/ {env.cap}</span>
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/[0.08]">
                <motion.div
                  initial={
                    shouldReduceMotion
                      ? { width: `${env.pct}%` }
                      : { width: '0%' }
                  }
                  animate={{ width: `${env.pct}%` }}
                  transition={{
                    duration: 0.7,
                    delay: 0.45 + index * 0.1,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="h-full rounded-full bg-[#04784a]"
                />
              </div>
            </div>
          ))}
        </div>
      </SelectionFrame>
    </div>
  );
}
