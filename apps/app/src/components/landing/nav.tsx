'use client';

import { Button } from '@budgetcap/ui/components/button';
import { MenuIcon, XIcon } from '@budgetcap/ui/icons';
import { cn } from '@budgetcap/ui/lib/utils';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ThemeToggle } from '@/components/theme-toggle';

const sections = [
  { label: 'Features', href: '#features' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Pricing', href: '#pricing' },
];

/**
 * Fixed top bar that turns solid once the page scrolls. Shows sign-in links
 * when signed out and a link into the app when signed in; on small screens
 * the links fold into a menu.
 */
export function LandingNav({ appHref }: { appHref: string | null }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,backdrop-filter] duration-300',
        scrolled || open
          ? 'border-border bg-background/85 backdrop-blur-md'
          : 'border-transparent bg-transparent',
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-md text-lg font-semibold tracking-tight focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <Image
            src="/budgetcap-logo.svg"
            alt=""
            width={32}
            height={32}
            className="size-8 object-contain"
          />
          BudgetCap
        </Link>

        <nav className="hidden items-center gap-8 text-sm font-medium text-muted-foreground md:flex">
          {sections.map((section) => (
            <a
              key={section.href}
              href={section.href}
              className="transition-colors hover:text-foreground"
            >
              {section.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <div className="hidden items-center gap-2 md:flex">
            <AccountLinks appHref={appHref} size="sm" />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="landing-menu"
            onClick={() => setOpen((current) => !current)}
          >
            {open ? (
              <XIcon aria-hidden="true" />
            ) : (
              <MenuIcon aria-hidden="true" />
            )}
          </Button>
        </div>
      </div>

      {open && (
        <div
          id="landing-menu"
          className="space-y-1 border-t border-border px-4 py-4 md:hidden"
        >
          {sections.map((section) => (
            <a
              key={section.href}
              href={section.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
            >
              {section.label}
            </a>
          ))}
          <div className="flex flex-col gap-2 border-t border-border pt-3">
            <AccountLinks appHref={appHref} size="lg" />
          </div>
        </div>
      )}
    </header>
  );
}

/** Sign-in and sign-up buttons, or a single link into the app when signed in. */
function AccountLinks({
  appHref,
  size,
}: {
  appHref: string | null;
  size: 'sm' | 'lg';
}) {
  if (appHref) {
    return (
      <Button
        size={size}
        nativeButton={false}
        render={<Link href={appHref}>Go to dashboard</Link>}
      />
    );
  }

  return (
    <>
      <Button
        variant="ghost"
        size={size}
        nativeButton={false}
        render={<Link href="/auth/signin">Sign in</Link>}
      />
      <Button
        size={size}
        nativeButton={false}
        render={<Link href="/auth/signup">Get started free</Link>}
      />
    </>
  );
}
