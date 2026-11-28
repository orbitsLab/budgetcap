'use client';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@budgetcap/ui/components/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@budgetcap/ui/components/select';
import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { cn } from '@budgetcap/ui/lib/utils';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo } from 'react';
import type { ReportsPayload } from '@/hooks/use-server-reports';
import {
  envelopeLabel,
  envelopeNames,
  spendingByEnvelope,
} from '@/lib/analytics';
import { formatCurrency } from '@/lib/currency';
import { formatMonthKey, type MonthKey } from '@/lib/dates';

export interface CompareOption {
  value: string;
  label: string;
}

const comparisonSkeletons = [
  'row-1',
  'row-2',
  'row-3',
  'row-4',
  'row-5',
  'row-6',
];

/**
 * Envelope spending in `month` next to `compareMonth`, with the change.
 * Rows open the month's transactions for that envelope.
 */
export function MonthComparison({
  reports,
  month,
  compareMonth,
  compareValue,
  compareOptions,
  onCompareChange,
  isPending,
}: {
  reports: ReportsPayload | null | undefined;
  month: MonthKey;
  compareMonth: MonthKey;
  compareValue: string;
  compareOptions: CompareOption[];
  onCompareChange: (value: string) => void;
  isPending: boolean;
}) {
  const rows = useMemo(() => {
    const names = envelopeNames(reports);
    const current = spendingByEnvelope(reports?.transactions ?? [], month);
    const compared = spendingByEnvelope(
      reports?.transactions ?? [],
      compareMonth,
    );

    return Array.from(
      new Set([...current.keys(), ...compared.keys()]),
      (id) => ({
        id,
        name: envelopeLabel(names, id),
        current: current.get(id) ?? 0,
        compared: compared.get(id) ?? 0,
      }),
    ).sort((a, b) => b.current + b.compared - (a.current + a.compared));
  }, [reports, month, compareMonth]);

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <CardTitle className="text-base font-medium">
          Spending compared
        </CardTitle>
        <Select
          value={compareValue}
          onValueChange={(value) => value && onCompareChange(value)}
          items={compareOptions}
        >
          <SelectTrigger
            size="sm"
            className="min-w-44"
            aria-label="Compare with"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end" className="w-auto min-w-(--anchor-width)">
            {compareOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
      {/* On wide screens the card matches its row's height and the table scrolls. */}
      <CardContent className="relative min-h-56 flex-1 lg:min-h-64">
        {isPending ? (
          <div aria-hidden="true">
            <div className="flex items-center gap-4 border-b py-2">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="ml-auto hidden h-3 w-14 sm:block" />
              <Skeleton className="h-3 w-14" />
              <Skeleton className="h-3 w-12" />
            </div>
            {comparisonSkeletons.map((key) => (
              <div key={key} className="flex h-10 items-center gap-4 border-b">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="ml-auto hidden h-3.5 w-16 sm:block" />
                <Skeleton className="h-3.5 w-16" />
                <Skeleton className="h-3.5 w-14" />
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <p className="flex h-56 items-center justify-center text-sm text-muted-foreground">
            No spending in {formatMonthKey(month, 'short')} or{' '}
            {formatMonthKey(compareMonth, 'short')}.
          </p>
        ) : (
          <div className="overflow-x-auto lg:absolute lg:inset-0 lg:overflow-y-auto lg:px-4">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 bg-card">
                <tr className="border-b text-xs text-muted-foreground">
                  <th className="py-2 text-left font-medium">Envelope</th>
                  <th className="hidden py-2 text-right font-medium sm:table-cell">
                    {formatMonthKey(compareMonth, 'short')}
                  </th>
                  <th className="py-2 text-right font-medium">
                    {formatMonthKey(month, 'short')}
                  </th>
                  <th className="py-2 text-right font-medium">Change</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <ComparisonRow
                    key={row.id ?? 'uncategorised'}
                    row={row}
                    href={
                      row.id
                        ? `/app/transactions?type=EXPENSE&envelope=${row.id}&month=${month}`
                        : null
                    }
                  />
                ))}
              </tbody>
              <ComparisonTotal rows={rows} />
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * One envelope's spending in both months. With `href`, the row opens the
 * envelope's transactions; the name is a real link for keyboard users.
 */
function ComparisonRow({
  row,
  href,
}: {
  row: { name: string; current: number; compared: number };
  href: string | null;
}) {
  const router = useRouter();
  const change = row.current - row.compared;

  return (
    <tr
      className={cn(
        'border-b last:border-0',
        href && 'cursor-pointer hover:bg-muted/50',
      )}
      onClick={(e) => {
        // The name link navigates on its own.
        if (!href || (e.target as HTMLElement).closest('a')) return;
        router.push(href);
      }}
    >
      <td className="max-w-[180px] truncate py-2.5">
        {href ? (
          <Link
            href={href}
            className="underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
          >
            {row.name}
          </Link>
        ) : (
          row.name
        )}
      </td>
      <td className="hidden whitespace-nowrap py-2.5 text-right tabular-nums text-muted-foreground sm:table-cell">
        {formatCurrency(row.compared)}
      </td>
      <td className="whitespace-nowrap py-2.5 pl-3 text-right tabular-nums">
        {formatCurrency(row.current)}
      </td>
      <td
        className={cn(
          'whitespace-nowrap py-2.5 pl-3 text-right tabular-nums',
          change > 0 && 'text-destructive',
          change < 0 && 'text-accent-foreground',
          change === 0 && 'text-muted-foreground',
        )}
      >
        <ChangeText change={change} />
      </td>
    </tr>
  );
}

/** Signed change, or a dash when nothing changed. */
function ChangeText({ change }: { change: number }) {
  if (change === 0) {
    return (
      <>
        <span aria-hidden="true">—</span>
        <span className="sr-only">No change</span>
      </>
    );
  }
  return (
    <>
      {change > 0 ? '+' : ''}
      {formatCurrency(change)}
    </>
  );
}

/** Both months' total spending and the change, under the envelope rows. */
function ComparisonTotal({
  rows,
}: {
  rows: { current: number; compared: number }[];
}) {
  const compared = rows.reduce((sum, row) => sum + row.compared, 0);
  const current = rows.reduce((sum, row) => sum + row.current, 0);
  const change = current - compared;

  return (
    <tfoot className="sticky bottom-0 bg-card">
      <tr className="border-t font-medium">
        <th scope="row" className="py-2.5 text-left font-medium">
          Total
        </th>
        <td className="hidden whitespace-nowrap py-2.5 text-right tabular-nums text-muted-foreground sm:table-cell">
          {formatCurrency(compared)}
        </td>
        <td className="whitespace-nowrap py-2.5 pl-3 text-right tabular-nums">
          {formatCurrency(current)}
        </td>
        <td
          className={cn(
            'whitespace-nowrap py-2.5 pl-3 text-right tabular-nums',
            change > 0 && 'text-destructive',
            change < 0 && 'text-accent-foreground',
            change === 0 && 'text-muted-foreground',
          )}
        >
          <ChangeText change={change} />
        </td>
      </tr>
    </tfoot>
  );
}
