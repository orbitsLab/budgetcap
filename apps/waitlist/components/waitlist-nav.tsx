'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { AnimatedTooltip } from '@/components/ui/animated-tooltip';

const COMMUNITY_MEMBERS = [
  {
    id: 1,
    name: 'Priya Sharma',
    designation: 'Household Lead · Mumbai',
    image:
      'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 2,
    name: 'Marcus Chen',
    designation: 'Envelope Planner · San Francisco',
    image:
      'https://images.unsplash.com/photo-1599566150163-29194dcaad36?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 3,
    name: 'Elena Vance',
    designation: 'Shared Budget · London',
    image:
      'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 4,
    name: 'Arjun Patel',
    designation: 'Early Adopter · Bengaluru',
    image:
      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 5,
    name: 'Sofia Lindqvist',
    designation: 'Multi-Currency · Berlin',
    image:
      'https://images.unsplash.com/photo-1544725176-7c40e5a71c5e?auto=format&fit=crop&w=400&q=80',
  },
];

export function WaitlistNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="relative z-30 mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-5 pb-3 sm:px-8">
      <Link
        href="/"
        className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#04784a]"
      >
        <Image
          src="/budgetcap-logo.svg"
          alt=""
          width={28}
          height={34}
          priority
          className="h-7 w-auto"
        />
        <span className="text-lg font-semibold tracking-tight text-[#111827]">
          BudgetCap
        </span>
      </Link>

      {/* biome-ignore lint/a11y/noStaticElementInteractions: hover/focus container for Community tooltip popover */}
      <div
        className="relative"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) {
            setOpen(false);
          }
        }}
      >
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((prev) => !prev)}
          className="group relative cursor-pointer py-1.5 text-sm font-medium text-[#111827] transition-colors hover:text-[#04784a] focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#04784a]"
        >
          <span>Community</span>
          <span
            aria-hidden="true"
            className="absolute bottom-0 left-0 h-[1.5px] w-full origin-left scale-x-0 bg-[#04784a] transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
          />
        </button>

        {open ? (
          <div className="absolute top-full right-0 z-40 pt-3">
            <div className="rounded-2xl border border-black/[0.08] bg-white/92 px-6 pt-16 pb-4 shadow-[0_20px_48px_-12px_rgba(15,23,42,0.16)] backdrop-blur-md">
              <div className="flex flex-row items-center justify-center pr-4">
                <AnimatedTooltip items={COMMUNITY_MEMBERS} />
              </div>
              <p className="mt-3 text-center text-xs font-medium text-[#374151]">
                Households building calm money habits together
              </p>
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}
