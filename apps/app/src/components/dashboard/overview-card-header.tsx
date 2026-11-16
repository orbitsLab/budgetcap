import { Button } from '@budgetcap/ui/components/button';
import { CardHeader, CardTitle } from '@budgetcap/ui/components/card';
import { ChevronRightIcon } from '@budgetcap/ui/icons';
import Link from 'next/link';

/** Title, a one-line description and a link to the full page for an overview panel. */
export function OverviewCardHeader({
  title,
  description,
  href,
  linkLabel,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  href?: string;
  linkLabel?: string;
  /** Shown in place of the link, e.g. a chart legend. */
  children?: React.ReactNode;
}) {
  return (
    <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
      <div className="min-w-0">
        <CardTitle className="text-base font-medium">{title}</CardTitle>
        {description && (
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      {children}
      {href && (
        <Button
          variant="ghost"
          size="sm"
          className="-mt-1 -mr-2 h-8 shrink-0 gap-1 text-xs text-accent-foreground hover:bg-primary/10 hover:text-accent-foreground"
          nativeButton={false}
          render={<Link href={href} />}
        >
          {linkLabel}
          <ChevronRightIcon className="size-3" />
        </Button>
      )}
    </CardHeader>
  );
}
