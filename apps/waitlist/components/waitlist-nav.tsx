'use client';

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';

export function WaitlistNav() {
  const [open, setOpen] = useState(false);
  const x = useMotionValue(0);
  const animationFrameRef = useRef<number | null>(null);
  const springConfig = { stiffness: 100, damping: 15 };

  const rotate = useSpring(useTransform(x, [-80, 80], [-18, 18]), springConfig);
  const translateX = useSpring(
    useTransform(x, [-80, 80], [-24, 24]),
    springConfig,
  );

  const handleMouseMove = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    const halfWidth = event.currentTarget.offsetWidth / 2;
    const offsetX = event.nativeEvent.offsetX;
    animationFrameRef.current = requestAnimationFrame(() => {
      x.set(offsetX - halfWidth);
    });
  };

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

      {/* biome-ignore lint/a11y/noStaticElementInteractions: hover/focus container for Community tooltip */}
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
          aria-describedby={open ? 'community-tooltip' : undefined}
          onMouseMove={handleMouseMove}
          onClick={() => setOpen((prev) => !prev)}
          className="group relative cursor-pointer py-1.5 text-sm font-medium text-[#111827] transition-colors hover:text-[#04784a] focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#04784a]"
        >
          <span>Community</span>
          <span
            aria-hidden="true"
            className="absolute bottom-0 left-0 h-[1.5px] w-full origin-left scale-x-0 bg-[#04784a] transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
          />
        </button>

        <AnimatePresence>
          {open ? (
            <motion.div
              id="community-tooltip"
              role="tooltip"
              initial={{ opacity: 0, y: -8, scale: 0.92 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                transition: {
                  type: 'spring',
                  stiffness: 260,
                  damping: 16,
                },
              }}
              exit={{ opacity: 0, y: -8, scale: 0.92 }}
              style={{
                translateX,
                rotate,
                whiteSpace: 'nowrap',
              }}
              className="pointer-events-none absolute top-full right-0 z-50 mt-2.5 flex flex-col items-center justify-center rounded-md bg-[#111827] px-4 py-2 text-xs shadow-xl"
            >
              <div className="absolute inset-x-10 -bottom-px z-30 h-px w-[20%] bg-gradient-to-r from-transparent via-emerald-500 to-transparent" />
              <div className="absolute -bottom-px left-10 z-30 h-px w-[40%] bg-gradient-to-r from-transparent via-sky-500 to-transparent" />
              <div className="relative z-30 text-sm font-semibold text-white">
                BudgetCap Community
              </div>
              <div className="text-xs text-neutral-300">
                Household forum · Coming soon
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </header>
  );
}
