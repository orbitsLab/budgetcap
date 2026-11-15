'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { cn } from '@budgetcap/ui/lib/utils';
import type { ServerEnvelope } from '@/hooks/use-server-budget';
import { formatCurrency } from '@/lib/currency';

export function EnvelopeBalancesSidebar({
  envelopes,
}: {
  envelopes: ServerEnvelope[];
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-medium">
          Envelope balances
        </CardTitle>
        <CardDescription>Available to spend this month.</CardDescription>
      </CardHeader>
      <CardContent>
        {envelopes.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No envelopes configured yet.
          </p>
        ) : (
          <ul className="max-h-[360px] divide-y overflow-y-auto">
            {envelopes.map((envelope) => (
              <li
                key={envelope.id}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <span className="min-w-0 truncate">{envelope.name}</span>
                <span
                  className={cn(
                    'shrink-0 font-medium tabular-nums',
                    envelope.availablePaise <= 0 && 'text-destructive',
                  )}
                >
                  {formatCurrency(envelope.availablePaise)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
