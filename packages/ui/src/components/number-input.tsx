import type * as React from 'react';

import { cn } from '../lib/utils';
import { Input } from './input';

type NumberInputProps = Omit<React.ComponentProps<'input'>, 'type'>;

/**
 * Text input that accepts decimal amounts without native number-input behavior.
 */
function NumberInput({ className, onChange, ...props }: NumberInputProps) {
  return (
    <Input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      className={cn('tabular-nums', className)}
      onChange={(event) => {
        const input = event.currentTarget;
        const sanitized = input.value
          .replace(/[^\d.]/g, '')
          .replace(/(\..*)\./g, '$1');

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
