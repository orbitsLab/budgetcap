'use client';

import { Label } from '@budgetcap/ui/components/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@budgetcap/ui/components/select';
import { Switch } from '@budgetcap/ui/components/switch';
import { useState } from 'react';

/** Days a recurring transaction can repeat on; the API stops at the 28th. */
const dayItems = Array.from({ length: 28 }, (_, index) => ({
  value: String(index + 1),
  label: String(index + 1),
}));

/** Day of month a repeat defaults to for a `YYYY-MM-DD` date, capped at 28. */
function defaultRecurringDay(date: string): number {
  return Math.min(Number(date.slice(8, 10)) || 1, 28);
}

/**
 * State for {@link RecurringField}. The day follows `date` until one is
 * picked. `payload` holds the repeat fields to send with the transaction.
 */
export function useRecurring(
  date: string,
  initial: { repeat: boolean; day: number | null } = {
    repeat: false,
    day: null,
  },
) {
  const [repeat, setRepeat] = useState(initial.repeat);
  const [pickedDay, setPickedDay] = useState(initial.day);
  const day = pickedDay ?? defaultRecurringDay(date);

  return {
    field: {
      repeat,
      day,
      onRepeatChange: setRepeat,
      onDayChange: setPickedDay,
    },
    payload: { isRecurring: repeat, recurringDayOfMonth: repeat ? day : null },
    reset: () => {
      setRepeat(false);
      setPickedDay(null);
    },
  };
}

/**
 * "Repeat every month" switch with the day of the month it repeats on. A
 * copy of the transaction is added on that day each month.
 */
export function RecurringField({
  idPrefix,
  repeat,
  day,
  onRepeatChange,
  onDayChange,
}: {
  idPrefix: string;
  repeat: boolean;
  day: number;
  onRepeatChange: (repeat: boolean) => void;
  onDayChange: (day: number) => void;
}) {
  const switchId = `${idPrefix}-repeat`;
  const dayId = `${idPrefix}-repeat-day`;

  return (
    <div className="space-y-2 rounded-lg border p-3">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={switchId} className="cursor-pointer">
          Repeat every month
        </Label>
        <Switch
          id={switchId}
          checked={repeat}
          onCheckedChange={onRepeatChange}
        />
      </div>
      {repeat && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Label htmlFor={dayId} className="font-normal text-muted-foreground">
            On day
          </Label>
          <Select
            value={String(day)}
            items={dayItems}
            onValueChange={(value) => value && onDayChange(Number(value))}
          >
            <SelectTrigger id={dayId} size="sm" className="w-20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {dayItems.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-xs text-muted-foreground">
            of each month, a copy is added automatically.
          </span>
        </div>
      )}
    </div>
  );
}
