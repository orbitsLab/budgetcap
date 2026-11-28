'use client';

import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@budgetcap/ui/components/command';
import {
  ArrowLeftRightIcon,
  ChartAreaIcon,
  Coins,
  CreditCardIcon,
  LayoutDashboardIcon,
  MailIcon,
  MonitorIcon,
  MoonIcon,
  SendIcon,
  SettingsIcon,
  SunIcon,
  TargetIcon,
  WalletIcon,
} from '@budgetcap/ui/icons';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { useCallback, useEffect, useState } from 'react';

/** Window event that opens the palette from outside the keyboard shortcut. */
const OPEN_EVENT = 'budgetcap:open-command-palette';

const pages = [
  { label: 'Overview', icon: LayoutDashboardIcon, href: '/app/dashboard' },
  { label: 'Accounts', icon: WalletIcon, href: '/app/accounts' },
  {
    label: 'Transactions',
    icon: ArrowLeftRightIcon,
    href: '/app/transactions',
  },
  { label: 'Transfers', icon: SendIcon, href: '/app/transfers' },
  { label: 'Budget', icon: Coins, href: '/app/budget' },
  { label: 'Envelopes', icon: MailIcon, href: '/app/envelopes' },
  { label: 'Goals', icon: TargetIcon, href: '/app/goals' },
  { label: 'Credit cards', icon: CreditCardIcon, href: '/app/cards' },
  { label: 'Analytics', icon: ChartAreaIcon, href: '/app/analytics' },
  { label: 'Settings', icon: SettingsIcon, href: '/app/settings' },
];

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { setTheme } = useTheme();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const openPalette = () => setOpen(true);
    document.addEventListener('keydown', down);
    window.addEventListener(OPEN_EVENT, openPalette);
    return () => {
      document.removeEventListener('keydown', down);
      window.removeEventListener(OPEN_EVENT, openPalette);
    };
  }, []);

  const run = useCallback((fn: () => void) => {
    setOpen(false);
    fn();
  }, []);

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title="Command Palette"
      description="Navigate BudgetCap and change the theme"
    >
      <Command>
        <CommandInput placeholder="Search pages…" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>

          <CommandGroup heading="Pages">
            {pages.map((page) => (
              <CommandItem
                key={page.href}
                onSelect={() => run(() => router.push(page.href))}
              >
                <page.icon className="size-4" />
                {page.label}
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Theme">
            <CommandItem onSelect={() => run(() => setTheme('light'))}>
              <SunIcon className="size-4" />
              Light mode
            </CommandItem>
            <CommandItem onSelect={() => run(() => setTheme('dark'))}>
              <MoonIcon className="size-4" />
              Dark mode
            </CommandItem>
            <CommandItem onSelect={() => run(() => setTheme('system'))}>
              <MonitorIcon className="size-4" />
              System theme
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}

/**
 * Header button that opens the command palette and shows its shortcut:
 * ⌘K on Apple platforms, Ctrl K elsewhere.
 */
export function CommandPaletteTrigger() {
  const [modifier, setModifier] = useState('⌘');

  useEffect(() => {
    if (!/Mac|iPhone|iPad/.test(navigator.platform)) setModifier('Ctrl');
  }, []);

  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      aria-label="Open command palette"
      className="hidden h-6 select-none items-center gap-1 rounded border bg-muted px-2 font-mono text-[10px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:flex"
    >
      <span className="text-xs">{modifier}</span>K
    </button>
  );
}
