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

const pages = [
  { label: 'Overview', icon: LayoutDashboardIcon, href: '/dashboard' },
  { label: 'Accounts', icon: WalletIcon, href: '/accounts' },
  {
    label: 'Transactions',
    icon: ArrowLeftRightIcon,
    href: '/transactions',
  },
  { label: 'Transfers', icon: SendIcon, href: '/transfers' },
  { label: 'Budget', icon: Coins, href: '/budget' },
  { label: 'Envelopes', icon: MailIcon, href: '/envelopes' },
  { label: 'Goals', icon: TargetIcon, href: '/goals' },
  { label: 'Analytics', icon: ChartAreaIcon, href: '/analytics' },
  { label: 'Settings', icon: SettingsIcon, href: '/settings' },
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
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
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
                <page.icon className="mr-2 size-4" />
                {page.label}
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Theme">
            <CommandItem onSelect={() => run(() => setTheme('light'))}>
              <SunIcon className="mr-2 size-4" />
              Light mode
            </CommandItem>
            <CommandItem onSelect={() => run(() => setTheme('dark'))}>
              <MoonIcon className="mr-2 size-4" />
              Dark mode
            </CommandItem>
            <CommandItem onSelect={() => run(() => setTheme('system'))}>
              <MonitorIcon className="mr-2 size-4" />
              System theme
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
