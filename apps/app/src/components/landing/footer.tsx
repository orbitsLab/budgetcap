import Image from 'next/image';
import Link from 'next/link';

const productLinks = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Pricing', href: '#pricing' },
];

const legalLinks = [
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Terms of Use', href: '/terms' },
];

/** Brand blurb and link groups; the account group follows the sign-in state. */
export function Footer({ appHref }: { appHref: string | null }) {
  const groups = [
    { title: 'Product', links: productLinks },
    {
      title: 'Account',
      links: appHref
        ? [{ label: 'Go to dashboard', href: appHref }]
        : [
            { label: 'Sign in', href: '/auth/signin' },
            { label: 'Register', href: '/auth/signup' },
          ],
    },
    { title: 'Legal', links: legalLinks },
  ];

  return (
    <footer className="border-t bg-muted/30 px-4 pt-14 pb-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-12 grid grid-cols-2 gap-8 sm:grid-cols-4">
          <div className="col-span-2 sm:col-span-1">
            <p className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
              <Image
                src="/budgetcap-logo.svg"
                alt=""
                width={32}
                height={32}
                className="size-8 object-contain"
              />
              BudgetCap
            </p>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Zero-based envelope budgeting for Indian households. Free forever.
            </p>
          </div>

          {groups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <p className="mb-3 text-xs font-semibold tracking-widest uppercase">
                {group.title}
              </p>
              <ul className="space-y-2">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-col items-center justify-between gap-3 border-t pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} BudgetCap. All rights reserved.</p>
          <p>Made with ❤️ for India 🇮🇳</p>
        </div>
      </div>
    </footer>
  );
}
