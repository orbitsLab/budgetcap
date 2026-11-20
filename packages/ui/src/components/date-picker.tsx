'use client';

import { format, parseISO } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import * as React from 'react';

import { cn } from '../lib/utils';
import { Button } from './button';
import { Calendar } from './calendar';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

function parseDate(value?: string): Date | undefined {
  if (!value) return undefined;
  const date = parseISO(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/**
 * Date field backed by the themed calendar instead of the browser picker.
 */
function DatePicker({
  id,
  value,
  onChange,
  placeholder = 'Pick a date',
  disabled,
  clearable = true,
  locale,
}: {
  id?: string;
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  clearable?: boolean;
  /** Locale the chosen date is shown in, e.g. `en-IN`. Defaults to the browser's. */
  locale?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const selected = parseDate(value);
  const [startMonth, endMonth] = React.useMemo(() => {
    const year = new Date().getFullYear();
    return [new Date(year - 20, 0), new Date(year + 20, 11)];
  }, []);

  function selectDate(date: Date) {
    onChange(format(date, 'yyyy-MM-dd'));
    setOpen(false);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            className={cn(
              'h-9 w-full justify-start gap-2 rounded-md px-2.5 text-left font-normal',
              !selected && 'text-muted-foreground',
            )}
          />
        }
      >
        <span className="truncate">
          {selected
            ? selected.toLocaleDateString(locale, {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })
            : placeholder}
        </span>
        <CalendarIcon className="ml-auto size-4 shrink-0 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selected}
          defaultMonth={selected}
          onSelect={(date) => {
            if (date) selectDate(date);
          }}
          captionLayout="dropdown"
          startMonth={startMonth}
          endMonth={endMonth}
          autoFocus
        />
        <div
          className={cn(
            'flex items-center border-t p-2',
            clearable ? 'justify-between' : 'justify-end',
          )}
        >
          {clearable && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              onClick={() => {
                onChange('');
                setOpen(false);
              }}
            >
              Clear
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
            onClick={() => selectDate(new Date())}
          >
            Today
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export { DatePicker };
