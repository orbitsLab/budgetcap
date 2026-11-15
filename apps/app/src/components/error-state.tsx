'use client';

import { Button } from '@budgetcap/ui/components/button';
import { AlertTriangleIcon, RotateCcwIcon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';

export function ErrorState({
  message = 'Something went wrong while loading this data.',
  onRetry,
  className,
}: {
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed py-12 text-center',
        className,
      )}
    >
      <AlertTriangleIcon className="size-5 text-muted-foreground" />
      <p className="text-sm text-muted-foreground">{message}</p>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          className="text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
          onClick={onRetry}
        >
          <RotateCcwIcon className="size-3.5" />
          Try again
        </Button>
      )}
    </div>
  );
}
