import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { cn } from '@budgetcap/ui/lib/utils';

/**
 * Loading rows for a list panel: an optional icon tile, a title and detail
 * line, an amount on the right and an optional progress bar underneath.
 */
export function ListSkeleton({
  rows,
  icon = false,
  detail = true,
  bar = false,
  divided = true,
  className,
}: {
  rows: number;
  icon?: boolean;
  detail?: boolean;
  bar?: boolean;
  divided?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(divided && 'divide-y divide-border/60', className)}
      aria-hidden="true"
    >
      {Array.from({ length: rows }, (_, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: placeholders have no identity
        <div key={index} className="space-y-2 py-2.5">
          <div className="flex items-center gap-3">
            {icon && <Skeleton className="size-8 shrink-0 rounded-lg" />}
            <div className="min-w-0 flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-2/5" />
              {detail && <Skeleton className="h-3 w-1/4" />}
            </div>
            <Skeleton className="h-3.5 w-20 shrink-0" />
          </div>
          {bar && <Skeleton className="h-1.5 w-full rounded-full" />}
        </div>
      ))}
    </div>
  );
}
