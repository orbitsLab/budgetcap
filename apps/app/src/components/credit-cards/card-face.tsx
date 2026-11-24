import { Skeleton } from '@budgetcap/ui/components/skeleton';
import { CreditCardIcon, NfcIcon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import type {
  CardBrand,
  ServerCreditCard,
} from '@/hooks/use-server-credit-cards';
import { cardBrandLabel, daysUntil, nextDayOfMonth } from '@/lib/credit-cards';
import { formatCurrency } from '@/lib/currency';
import { formatTransactionDate } from '@/lib/transactions';

/** Days before the due date when an unpaid bill starts to stand out. */
export const DUE_SOON_DAYS = 5;

/** Next due date, days left, and how urgent it is when something is owed. */
export function dueInfo(card: ServerCreditCard) {
  const date = nextDayOfMonth(card.dueDay);
  const days = daysUntil(date);
  const owes = card.owedMinor > 0;
  return {
    date,
    days,
    urgency:
      !owes || days > DUE_SOON_DAYS
        ? ('none' as const)
        : days <= 1
          ? ('now' as const)
          : ('soon' as const),
  };
}

/** Card network shown as a small wordmark in the card's top corner. */
function NetworkMark({ brand }: { brand: CardBrand }) {
  const label = cardBrandLabel(brand);
  switch (brand) {
    case 'MASTERCARD':
      return (
        <svg viewBox="0 0 38 24" className="h-[1.6em] w-auto" role="img">
          <title>{label}</title>
          <circle cx="14" cy="12" r="9" fill="#eb001b" />
          <circle cx="24" cy="12" r="9" fill="#f79e1b" />
          <path d="M19 4.4a9 9 0 0 1 0 15.2 9 9 0 0 1 0-15.2Z" fill="#ff5f00" />
        </svg>
      );
    case 'VISA':
      return (
        <span className="text-[1.4em] font-black italic tracking-tight">
          VISA
        </span>
      );
    case 'RUPAY':
      return (
        <span className="text-[1.1em] font-bold italic tracking-tight">
          RuPay
        </span>
      );
    case 'AMEX':
      return (
        <span className="rounded-sm bg-[#2e77bc] px-[0.4em] py-[0.15em] text-[0.8em] font-bold tracking-wide text-white">
          AMEX
        </span>
      );
    case 'DINERS':
      return (
        <span className="text-[0.8em] font-semibold tracking-wide">
          Diners Club
        </span>
      );
    case 'DISCOVER':
      return (
        <span className="text-[0.9em] font-bold tracking-wide">DISCOVER</span>
      );
    default:
      return <CreditCardIcon className="size-[1.4em]" aria-label={label} />;
  }
}

/**
 * A credit card drawn like the physical one: name, network, chip, the last
 * four digits, what it owes and when the payment is due.
 */
export function CardFace({
  card,
  className,
}: {
  card: ServerCreditCard;
  className?: string;
}) {
  const due = dueInfo(card);

  return (
    <div
      className={cn(
        '@container relative isolate aspect-[1.586/1] w-full overflow-hidden rounded-2xl',
        'bg-linear-to-br from-neutral-800 via-neutral-900 to-neutral-950 text-white shadow-[0_12px_32px_-16px_rgb(0_0_0/0.55)] ring-1 ring-white/10 dark:from-neutral-700 dark:via-neutral-800 dark:to-neutral-900',
        className,
      )}
    >
      {/* Soft green sheen from the top corner, in the theme's primary. */}
      <span
        className="absolute inset-0 -z-10 bg-radial-[at_100%_0%] from-primary/25 to-transparent to-60%"
        aria-hidden="true"
      />

      {/* Everything inside scales with the card's width, like a real card. */}
      <div className="absolute inset-0 flex flex-col justify-between p-[6cqw]">
        <div className="flex items-start justify-between gap-3 text-[clamp(0.8125rem,4.2cqw,1.0625rem)]">
          <p className="min-w-0 truncate font-medium">{card.name}</p>
          <div className="flex h-[1.6em] shrink-0 items-center">
            <NetworkMark brand={card.brand} />
          </div>
        </div>

        <div className="flex items-center gap-[3cqw]" aria-hidden="true">
          <span className="h-[7cqw] w-[10cqw] rounded-[1.5cqw] bg-linear-to-br from-amber-200 via-amber-400 to-amber-600 shadow-inner" />
          <NfcIcon className="size-[5cqw] text-white/60" />
        </div>

        <p className="font-mono text-[clamp(0.75rem,4.4cqw,1.25rem)] tracking-[0.16em] whitespace-nowrap tabular-nums">
          <span aria-hidden="true">•••• •••• •••• </span>
          {card.lastFour ? (
            <>
              <span className="sr-only">Ending in </span>
              {card.lastFour}
            </>
          ) : (
            <span aria-hidden="true">••••</span>
          )}
        </p>

        <div className="flex items-end justify-between gap-3 text-[clamp(0.8125rem,4.2cqw,1.0625rem)]">
          <div className="min-w-0">
            <p className="text-[0.7em] tracking-wider text-white/60 uppercase">
              Owed
            </p>
            <p className="truncate font-semibold tabular-nums">
              {formatCurrency(card.owedMinor)}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[0.7em] tracking-wider text-white/60 uppercase">
              Due
            </p>
            <p
              className={cn(
                'font-semibold tabular-nums',
                due.urgency === 'soon' && 'text-amber-300',
                due.urgency === 'now' && 'text-red-300',
              )}
            >
              {formatTransactionDate(due.date)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Loading state shaped like a card face. */
export function CardFaceSkeleton({ className }: { className?: string }) {
  return (
    <Skeleton
      className={cn('aspect-[1.586/1] w-full rounded-2xl', className)}
    />
  );
}
