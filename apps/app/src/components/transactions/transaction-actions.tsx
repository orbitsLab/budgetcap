'use client';

import { Button } from '@budgetcap/ui/components/button';
import { DownloadIcon, XIcon } from '@budgetcap/ui/icons';

export function TransactionActions({
  selectedCount,
  onExport,
  onClear,
}: {
  selectedCount: number;
  onExport: () => void;
  onClear: () => void;
}) {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex justify-center p-4 md:pl-[calc(var(--sidebar-width)+1rem)]">
      <div className="flex items-center gap-3 rounded-xl border bg-card px-4 py-2.5 shadow-lg">
        <span className="text-sm font-medium tabular-nums">
          {selectedCount} selected
        </span>
        <div className="h-4 w-px bg-border" />
        <Button
          variant="outline"
          size="sm"
          className="text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
          onClick={onExport}
        >
          <DownloadIcon className="size-3.5" />
          Export CSV
        </Button>
        <Button variant="ghost" size="sm" onClick={onClear}>
          <XIcon className="size-3.5" />
          Clear
        </Button>
      </div>
    </div>
  );
}
