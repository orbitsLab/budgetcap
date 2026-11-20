'use client';

import { Card, CardContent } from '@budgetcap/ui/components/card';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { cn } from '@budgetcap/ui/lib/utils';
import { animate, useReducedMotion } from '@budgetcap/ui/motion';
import { useEffect, useRef, useState } from 'react';
import { formatCurrency } from '@/lib/currency';

/**
 * Responsive grid for stat cards: two per row on phones, with an odd last
 * card spanning the full row, and four per row on wider screens.
 */
export function StatGrid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-3 [&>*:last-child:nth-child(odd)]:col-span-2 sm:[&>*:last-child:nth-child(odd)]:col-span-1 lg:grid-cols-4">
      {children}
    </div>
  );
}

/**
 * Labelled headline figure. A number is an amount in minor units, formatted as
 * currency and counted up or down when it changes. `negative` renders the
 * value in the destructive colour; `hint` adds a short line under it.
 */
export function StatCard({
  label,
  value,
  negative = false,
  hint,
}: {
  label: string;
  value: number;
  negative?: boolean;
  hint?: string;
}) {
  return (
    <Card className="bg-linear-to-t from-primary/5 to-card">
      <CardContent>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p
          className={cn(
            'mt-1 text-lg font-semibold tabular-nums tracking-tight sm:text-xl',
            negative && 'text-destructive',
          )}
        >
          <CountingAmount minor={value} />
        </p>
        {hint && (
          <p className="mt-1 text-xs text-pretty text-muted-foreground">
            {hint}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/** Placeholder matching a {@link StatCard} while its data loads. */
export function StatCardSkeleton() {
  return <Skeleton className="h-[74px] rounded-xl" />;
}

/**
 * Currency amount that animates from its previous value to the new one, or
 * jumps straight there when the user prefers reduced motion.
 */
export function CountingAmount({ minor }: { minor: number }) {
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(minor);
  const shownRef = useRef(minor);

  useEffect(() => {
    if (reduceMotion || shownRef.current === minor) {
      shownRef.current = minor;
      setShown(minor);
      return;
    }
    const controls = animate(shownRef.current, minor, {
      duration: 0.45,
      ease: 'easeOut',
      onUpdate: (latest) => {
        shownRef.current = Math.round(latest);
        setShown(shownRef.current);
      },
    });
    return () => controls.stop();
  }, [minor, reduceMotion]);

  return formatCurrency(shown);
}
