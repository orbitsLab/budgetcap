import { Button } from '@budgetcap/ui/components/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { Progress } from '@budgetcap/ui/components/progress';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { ChevronRightIcon } from '@budgetcap/ui/icons';
import Link from 'next/link';
import type { EnvelopeSetWithData } from '@/hooks/use-budget';
import { formatCurrency } from '@/lib/currency';

export function BudgetProgress({
  sets,
  isPending,
}: {
  sets: EnvelopeSetWithData[] | null | undefined;
  isPending: boolean;
}) {
  const envelopes = (sets ?? [])
    .flatMap((set) =>
      set.envelopes.map((envelope) => ({ ...envelope, setName: set.name })),
    )
    .filter(
      (envelope) => envelope.allocatedPaise > 0 || envelope.spentPaise > 0,
    )
    .sort((a, b) => {
      const ratioA = a.allocatedPaise > 0 ? a.spentPaise / a.allocatedPaise : 0;
      const ratioB = b.allocatedPaise > 0 ? b.spentPaise / b.allocatedPaise : 0;
      return ratioB - ratioA;
    })
    .slice(0, 6);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base font-medium">Budget progress</CardTitle>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 gap-1 text-xs text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
          nativeButton={false}
          render={<Link href="/budget" />}
        >
          View budget
          <ChevronRightIcon className="size-3" />
        </Button>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <Skeleton className="h-52 w-full" />
        ) : envelopes.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-muted-foreground">
              No envelopes with allocations this month.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="mt-3 text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
              nativeButton={false}
              render={<Link href="/budget" />}
            >
              Set up budget
            </Button>
          </div>
        ) : (
          <ul className="space-y-4">
            {envelopes.map((envelope) => {
              const ratio =
                envelope.allocatedPaise > 0
                  ? (envelope.spentPaise / envelope.allocatedPaise) * 100
                  : 0;
              const over = envelope.spentPaise > envelope.allocatedPaise;

              return (
                <li key={envelope.id} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate font-medium">
                      {envelope.name}
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                      {formatCurrency(envelope.spentPaise)} of{' '}
                      {formatCurrency(envelope.allocatedPaise)}
                    </span>
                  </div>
                  <Progress
                    value={Math.min(ratio, 100)}
                    className={
                      over
                        ? '[&_[data-slot=progress-indicator]]:bg-destructive'
                        : undefined
                    }
                  />
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
