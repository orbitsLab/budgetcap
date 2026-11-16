'use client';

import { cn } from '@budgetcap/ui/lib/utils';
import { useId, useState } from 'react';
import type { MonthBalance } from '@/lib/balances';
import { formatCurrency } from '@/lib/currency';
import { formatMonthKey } from '@/lib/dates';

const WIDTH = 300;
const HEIGHT = 48;
/** Space kept above and below the line so it never touches the edges. */
const PAD = 4;

/**
 * Month-end balances as a filled line. Hovering or dragging across it shows
 * the balance at the end of each month; the newest month is shown otherwise.
 */
export function BalanceSparkline({
  balances,
  negative = false,
  className,
  onClick,
}: {
  balances: MonthBalance[];
  negative?: boolean;
  className?: string;
  onClick?: () => void;
}) {
  const gradientId = useId();
  const [hovered, setHovered] = useState<number | null>(null);
  if (balances.length < 2) return null;

  const values = balances.map((point) => point.balance);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const coords = values.map((value, index) => ({
    x: (index / (values.length - 1)) * WIDTH,
    y:
      max === min
        ? HEIGHT / 2
        : HEIGHT - PAD - ((value - min) / range) * (HEIGHT - PAD * 2),
  }));
  const line = coords.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`);
  const area = `M0,${HEIGHT} L${line.join(' L')} L${WIDTH},${HEIGHT} Z`;

  const activeIndex = hovered ?? balances.length - 1;
  const active = balances[activeIndex];
  const dot = coords[activeIndex];
  const first = balances[0];
  const last = balances[balances.length - 1];
  const summary = `Balance went from ${formatCurrency(first.balance)} at the end of ${formatMonthKey(first.month)} to ${formatCurrency(last.balance)} now.`;

  function pointAt(event: React.PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const fraction = (event.clientX - box.left) / box.width;
    setHovered(
      Math.min(
        balances.length - 1,
        Math.max(0, Math.round(fraction * (balances.length - 1))),
      ),
    );
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: pointer shortcut to the card's own link, which keyboard users reach directly.
    // biome-ignore lint/a11y/useKeyWithClickEvents: same as above.
    <div className={cn('space-y-1.5', className)} onClick={onClick}>
      <div className="flex items-baseline justify-between gap-3 text-xs">
        <span className="text-muted-foreground">
          {hovered === null
            ? `${balances.length}-month trend`
            : `End of ${formatMonthKey(active.month)}`}
        </span>
        <span
          className={cn(
            'font-medium tabular-nums transition-opacity',
            hovered === null && 'opacity-0',
          )}
        >
          {formatCurrency(active.balance)}
        </span>
      </div>

      <div
        className="relative h-12 touch-none"
        onPointerMove={pointAt}
        onPointerDown={pointAt}
        onPointerLeave={() => setHovered(null)}
        role="img"
        aria-label={summary}
      >
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          className={cn(
            'size-full overflow-visible',
            negative ? 'text-destructive' : 'text-primary',
          )}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity={0.22} />
              <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
            </linearGradient>
          </defs>
          <path d={area} fill={`url(#${gradientId})`} />
          <polyline
            points={line.join(' ')}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          {hovered !== null && (
            <line
              x1={dot.x}
              x2={dot.x}
              y1={0}
              y2={HEIGHT}
              stroke="currentColor"
              strokeOpacity={0.3}
              strokeDasharray="2 3"
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
        {/* HTML dot so it stays round while the SVG stretches. */}
        <span
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card',
            negative ? 'bg-destructive' : 'bg-primary',
          )}
          style={{
            left: `${(dot.x / WIDTH) * 100}%`,
            top: `${(dot.y / HEIGHT) * 100}%`,
          }}
        />
      </div>

      <div
        className="flex justify-between text-[11px] text-muted-foreground"
        aria-hidden="true"
      >
        {balances.map((point, index) => (
          <span
            key={point.month}
            className={cn(index === activeIndex && 'text-foreground')}
          >
            {formatMonthKey(point.month, 'month')}
          </span>
        ))}
      </div>
    </div>
  );
}
