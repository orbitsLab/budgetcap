'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@budgetcap/ui/components/popover';
import { ChevronLeftIcon, ChevronRightIcon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import { useState } from 'react';
import {
  currentMonthKey,
  formatMonthKey,
  type MonthKey,
  parseMonthKey,
  shiftMonthKey,
  toMonthKey,
} from '@/lib/dates';

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

/**
 * Month selector: previous/next arrows around a button that opens a
 * year-by-year grid of months. Months after `max` are disabled and months
 * missing from `activeMonths` are dimmed. With `allowAll`, the value can
 * also be `'all'`.
 */
export function MonthPicker({
  value,
  onChange,
  max,
  activeMonths,
  allowAll = false,
  className,
}: {
  value: MonthKey | 'all';
  onChange: (value: MonthKey | 'all') => void;
  max?: MonthKey;
  activeMonths?: ReadonlySet<string>;
  allowAll?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = value === 'all' ? null : value;
  const [viewYear, setViewYear] = useState(
    () => parseMonthKey(selected ?? currentMonthKey()).year,
  );

  const outOfRange = (key: MonthKey) => max !== undefined && key > max;

  function pick(next: MonthKey | 'all') {
    onChange(next);
    setOpen(false);
  }

  const previous = selected ? shiftMonthKey(selected, -1) : null;
  const next = selected ? shiftMonthKey(selected, 1) : null;
  const thisMonth = currentMonthKey();

  return (
    <div className={cn('flex items-center gap-1', className)}>
      {selected && (
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous month"
          disabled={!previous || outOfRange(previous)}
          onClick={() => previous && onChange(previous)}
        >
          <ChevronLeftIcon className="size-4" />
        </Button>
      )}

      <Popover
        open={open}
        onOpenChange={(nextOpen) => {
          if (nextOpen) {
            setViewYear(parseMonthKey(selected ?? thisMonth).year);
          }
          setOpen(nextOpen);
        }}
      >
        <PopoverTrigger
          render={
            <Button
              variant={selected ? 'ghost' : 'outline'}
              className="min-w-36 px-3 font-medium tabular-nums"
            />
          }
        >
          <span aria-live="polite">
            {selected ? formatMonthKey(selected) : 'All months'}
          </span>
        </PopoverTrigger>
        <PopoverContent align="center" className="w-64 gap-3 p-3">
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label="Previous year"
              onClick={() => setViewYear((year) => year - 1)}
            >
              <ChevronLeftIcon className="size-4" />
            </Button>
            <span className="text-sm font-medium tabular-nums">{viewYear}</span>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label="Next year"
              disabled={
                max !== undefined && viewYear >= parseMonthKey(max).year
              }
              onClick={() => setViewYear((year) => year + 1)}
            >
              <ChevronRightIcon className="size-4" />
            </Button>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {MONTHS.map((month) => {
              const key = toMonthKey(viewYear, month);
              const isSelected = key === selected;
              const isCurrent = key === thisMonth;
              const hasData = !activeMonths || activeMonths.has(key);

              return (
                <button
                  key={key}
                  type="button"
                  disabled={outOfRange(key)}
                  aria-pressed={isSelected}
                  aria-label={formatMonthKey(key)}
                  onClick={() => pick(key)}
                  className={cn(
                    'rounded-md py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-30',
                    isSelected
                      ? 'bg-primary font-medium text-primary-foreground'
                      : 'hover:bg-muted',
                    !isSelected && !hasData && 'text-muted-foreground',
                    !isSelected &&
                      isCurrent &&
                      'font-medium text-accent-foreground ring-1 ring-primary/40',
                  )}
                >
                  {formatMonthKey(key, 'month')}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 border-t pt-2">
            {allowAll ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => pick('all')}
                aria-pressed={value === 'all'}
              >
                All months
              </Button>
            ) : (
              <span />
            )}
            <Button
              variant="ghost"
              size="sm"
              className="text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
              disabled={outOfRange(thisMonth) || selected === thisMonth}
              onClick={() => pick(thisMonth)}
            >
              This month
            </Button>
          </div>
        </PopoverContent>
      </Popover>

      {selected && (
        <Button
          variant="outline"
          size="icon"
          aria-label="Next month"
          disabled={!next || outOfRange(next)}
          onClick={() => next && onChange(next)}
        >
          <ChevronRightIcon className="size-4" />
        </Button>
      )}
    </div>
  );
}
