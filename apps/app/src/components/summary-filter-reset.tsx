import { XIcon } from '@budgetcap/ui/icons';

/**
 * Click handler for a summary card: clicking anywhere except a button or
 * link calls `onClear`, so an empty spot undoes a legend filter.
 */
export function clearOnBackgroundClick(onClear: () => void) {
  return (event: React.MouseEvent) => {
    if ((event.target as HTMLElement).closest('button, a')) return;
    onClear();
  };
}

/** Small "Show all" link shown on a summary card while a filter is picked. */
export function ShowAllButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-accent-foreground hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <XIcon className="size-3" aria-hidden="true" />
      Show all
    </button>
  );
}
