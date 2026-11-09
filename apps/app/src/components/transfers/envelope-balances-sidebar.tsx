'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import { MailIcon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import type { ServerEnvelope } from '@/hooks/use-server-budget';

interface EnvelopeBalancesSidebarProps {
  envelopes: ServerEnvelope[];
}

export function EnvelopeBalancesSidebar({
  envelopes,
}: EnvelopeBalancesSidebarProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <MailIcon className="size-4 text-primary" /> Envelope Balances
        </CardTitle>
        <CardDescription>
          Available spending balance per category
        </CardDescription>
      </CardHeader>
      <CardContent>
        {envelopes.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">
            No envelopes configured yet.
          </p>
        ) : (
          <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
            {envelopes.map((env) => {
              const avail = env.availablePaise / 100;
              const isLow = avail <= 0;
              return (
                <div
                  key={env.id}
                  className="flex items-center justify-between p-2 rounded-lg border bg-muted/20 text-xs"
                >
                  <span className="font-medium truncate max-w-[130px]">
                    {env.name}
                  </span>
                  <span
                    className={cn(
                      'font-bold tabular-nums',
                      isLow
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-foreground',
                    )}
                  >
                    ₹{avail.toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
