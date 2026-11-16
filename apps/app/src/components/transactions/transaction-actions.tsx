'use client';

import { Button } from '@budgetcap/ui/components/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@budgetcap/ui/components/dropdown-menu';
import {
  DownloadIcon,
  FolderInputIcon,
  Trash2Icon,
  XIcon,
} from '@budgetcap/ui/icons';
import type { ServerEnvelope } from '@/hooks/use-server-budget';
import type { ServerTransaction } from '@/hooks/use-server-transactions';

/**
 * Floating bar for the selected rows: move expenses to another envelope,
 * export, delete or clear the selection. Hidden when nothing is selected.
 */
export function TransactionActions({
  selected,
  envelopes,
  isPending,
  onMove,
  onDelete,
  onExport,
  onClear,
}: {
  selected: ServerTransaction[];
  envelopes: ServerEnvelope[];
  isPending: boolean;
  /** `null` moves the expenses out of any envelope. */
  onMove: (envelopeId: string | null) => void;
  onDelete: () => void;
  onExport: () => void;
  onClear: () => void;
}) {
  if (selected.length === 0) return null;

  const expenseCount = selected.filter(
    (transaction) => transaction.type === 'EXPENSE',
  ).length;
  const skipped = selected.length - expenseCount;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex justify-center p-4 md:pl-[calc(var(--sidebar-width)+1rem)]">
      <div className="flex items-center gap-1 rounded-xl border bg-popover p-1.5 pl-4 shadow-lg ring-1 ring-foreground/5">
        <span className="pr-2 text-sm font-medium whitespace-nowrap tabular-nums">
          {selected.length} selected
        </span>
        <div className="h-5 w-px bg-border" />

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                size="sm"
                aria-label="Move to envelope"
                disabled={isPending || expenseCount === 0}
                title={
                  expenseCount === 0
                    ? 'Only expenses can be moved between envelopes'
                    : undefined
                }
              />
            }
          >
            <FolderInputIcon className="size-3.5" />
            <span className="hidden sm:inline">Move</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="top"
            align="start"
            className="max-h-80 min-w-56"
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                Move {expenseCount}{' '}
                {expenseCount === 1 ? 'expense' : 'expenses'} to
                {skipped > 0 && (
                  <span className="block font-normal">
                    {skipped} income or transfer{' '}
                    {skipped === 1 ? 'row stays' : 'rows stay'} put
                  </span>
                )}
              </DropdownMenuLabel>
              {envelopes
                .filter((envelope) => !envelope.isArchived)
                .map((envelope) => (
                  <DropdownMenuItem
                    key={envelope.id}
                    onClick={() => onMove(envelope.id)}
                  >
                    {envelope.name}
                  </DropdownMenuItem>
                ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onMove(null)}>
              Uncategorised
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          variant="ghost"
          size="sm"
          aria-label="Export CSV"
          disabled={isPending}
          onClick={onExport}
        >
          <DownloadIcon className="size-3.5" />
          <span className="hidden sm:inline">Export</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Delete selected"
          disabled={isPending}
          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={onDelete}
        >
          <Trash2Icon className="size-3.5" />
          <span className="hidden sm:inline">Delete</span>
        </Button>
        <div className="h-5 w-px bg-border" />
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Clear selection"
          onClick={onClear}
        >
          <XIcon className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}
