'use client';

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@budgetcap/ui/components/breadcrumb';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Fragment } from 'react';
import { useServerAccounts } from '@/hooks/use-server-accounts';
import { useServerEnvelopeSets } from '@/hooks/use-server-budget';
import { useServerCreditCards } from '@/hooks/use-server-credit-cards';

const labelMap: Record<string, string> = {
  dashboard: 'Overview',
  accounts: 'Accounts',
  cards: 'Credit cards',
  transactions: 'Transactions',
  transfers: 'Transfers',
  budget: 'Budget',
  envelopes: 'Envelopes',
  goals: 'Goals',
  analytics: 'Analytics',
  settings: 'Settings',
  onboarding: 'Onboarding',
};

/** Name of the item a detail page shows, by the list segment before its id. */
const detailNames: Record<string, (props: { id: string }) => React.ReactNode> =
  {
    cards: CardName,
    accounts: AccountName,
    envelopes: EnvelopeName,
    goals: EnvelopeName,
  };

export function DynamicBreadcrumb() {
  const pathname = usePathname();
  // Every app page lives under /app, so that segment is left out of the trail.
  const segments = pathname.split('/').filter(Boolean).slice(1);

  if (segments.length === 0) return null;

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {segments.map((segment, index) => {
          const href = `/app/${segments.slice(0, index + 1).join('/')}`;
          const label =
            labelMap[segment] ||
            segment.charAt(0).toUpperCase() + segment.slice(1);
          const isLast = index === segments.length - 1;
          const DetailName = detailNames[segments[index - 1]];

          return (
            <Fragment key={href}>
              <BreadcrumbItem>
                {isLast ? (
                  <BreadcrumbPage>
                    {DetailName ? <DetailName id={segment} /> : label}
                  </BreadcrumbPage>
                ) : (
                  <BreadcrumbLink render={<Link href={href} />}>
                    {label}
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!isLast && <BreadcrumbSeparator />}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

/** Name of the credit card with `id`, or "Card" until the cards load. */
function CardName({ id }: { id: string }) {
  const { data: cards } = useServerCreditCards();
  return cards?.find((card) => card.id === id)?.name ?? 'Card';
}

/** Name of the account with `id`, or "Account" until the accounts load. */
function AccountName({ id }: { id: string }) {
  const { data: accounts } = useServerAccounts();
  return accounts?.find((account) => account.id === id)?.name ?? 'Account';
}

/** Name of the envelope or goal with `id`, or "Envelope" until they load. */
function EnvelopeName({ id }: { id: string }) {
  const { data: sets } = useServerEnvelopeSets();
  return (
    sets?.flatMap((set) => set.envelopes).find((envelope) => envelope.id === id)
      ?.name ?? 'Envelope'
  );
}
