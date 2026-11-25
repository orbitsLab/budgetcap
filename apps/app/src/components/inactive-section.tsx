'use client';

import { ChevronDownIcon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { useId, useState } from 'react';

/**
 * Inactive accounts and cards, or archived goals, folded away under a toggle
 * below the active ones.
 */
export function InactiveSection({
  label = 'Inactive',
  count,
  description,
  children,
}: {
  label?: string;
  count: number;
  description: string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <section className="space-y-4 border-t pt-4">
      <div className="space-y-0.5">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((current) => !current)}
          className="-ml-1 inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <ChevronDownIcon
            className={cn('size-4 transition-transform', !open && '-rotate-90')}
            aria-hidden="true"
          />
          {label} · {count}
        </button>
        <p className="text-xs text-muted-foreground text-pretty">
          {description}
        </p>
      </div>
      {open && <div id={panelId}>{children}</div>}
    </section>
  );
}
