import type * as React from 'react';

import { cn } from '../lib/utils';
import { Input } from './input';

type NumberInputProps = Omit<React.ComponentProps<'input'>, 'type'> & {
  /** Keeps a leading minus sign, for amounts such as a balance owed. */
  allowNegative?: boolean;
};

/**
 * Text input for money amounts without native number-input behavior. Keeps
 * digits and one decimal point with at most two decimal places.
 */
function NumberInput({
  className,
  onChange,
  allowNegative = false,
  ...props
}: NumberInputProps) {
  return (
    <Input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      className={cn('tabular-nums', className)}
      onChange={(event) => {
        const input = event.currentTarget;
        const negative =
          allowNegative && input.value.trimStart().startsWith('-');
        const digits = input.value
          .replace(/[^\d.]/g, '')
          .replace(/(\..*)\./g, '$1')
          .replace(/(\.\d{2})\d+$/, '$1');
        const sanitized = negative ? `-${digits}` : digits;

        if (sanitized !== input.value) {
          input.value = sanitized;
        }

        onChange?.(event);
      }}
      {...props}
    />
  );
}

export { NumberInput };
