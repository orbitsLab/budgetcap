'use client';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@budgetcap/ui/components/sidebar';
import {
  ArrowLeftRightIcon,
  BellIcon,
  BriefcaseBusiness,
  ChartAreaIcon,
  Coins,
  CreditCardIcon,
  LayoutDashboardIcon,
  LifeBuoyIcon,
  MailIcon,
  SettingsIcon,
  TargetIcon,
  WalletIcon,
} from '@budgetcap/ui/icons';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getStoredUser } from '@/lib/auth-client';
import { NavMain } from './nav-main';
import { NavSecondary } from './nav-secondary';
import { NavUser } from './nev-user';

const data = {
  user: {
    name: 'Kuntal Majee',
    email: 'test1234example@example.com',
    avatar: '/avatars/user.jpg',
  },
  navDaily: [
    { title: 'Overview', url: '/dashboard', icon: <LayoutDashboardIcon /> },
    { title: 'Accounts', url: '/accounts', icon: <WalletIcon /> },
    {
      title: 'Transactions',
      url: '/transactions',
      icon: <ArrowLeftRightIcon />,
    },
    { title: 'Cards', url: '/cards', icon: <CreditCardIcon /> },
  ],
  navMoney: [
    {
      title: 'Transactions & Transfers',
      url: '/transfers',
      icon: <ArrowLeftRightIcon />,
    },
    { title: 'Budget', url: '/budget', icon: <Coins /> },
    { title: 'Envelopes', url: '/envelopes', icon: <MailIcon /> },
    { title: 'Goals', url: '/goals', icon: <TargetIcon /> },
    // { title: 'Crypto', url: '/crypto', icon: <BitcoinIcon /> },
  ],
  navInsights: [
    { title: 'Portfolio', url: '/portfolio', icon: <BriefcaseBusiness /> },
    { title: 'Analytics', url: '/analytics', icon: <ChartAreaIcon /> },
  ],
  // navAuth: [
  //   { title: 'Sign In', url: '/sign-in', icon: <LogInIcon /> },
  //   { title: 'Sign Up', url: '/sign-up', icon: <UserPlusIcon /> },
  // ],
  navSecondary: [
    { title: 'Notifications', url: '/notifications', icon: <BellIcon /> },
    { title: 'Settings', url: '/settings', icon: <SettingsIcon /> },
    { title: 'Help & Support', url: '/support', icon: <LifeBuoyIcon /> },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const [user, setUser] = useState(data.user);

  useEffect(() => {
    function syncUser() {
      const stored = getStoredUser();
      if (stored) {
        setUser({
          name: stored.name || stored.email.split('@')[0],
          email: stored.email,
          avatar: '/avatars/user.jpg',
        });
      }
    }

    syncUser();
    window.addEventListener('budgetcap_auth_change', syncUser);
    window.addEventListener('storage', syncUser);
    return () => {
      window.removeEventListener('budgetcap_auth_change', syncUser);
      window.removeEventListener('storage', syncUser);
    };
  }, []);

  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/dashboard" />}>
              <Image
                src="/budgetcap-logo.svg"
                alt=""
                width={32}
                height={32}
                className="size-8 shrink-0 object-contain"
              />
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">BudgetCap</span>
                <span className="truncate text-xs text-muted-foreground">
                  Dashboard
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navDaily} label="Daily" />
        <NavMain items={data.navMoney} label="Money" />
        <NavMain items={data.navInsights} label="Insights" />
        {/* <NavMain items={data.navAuth} label="Auth" /> */}
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  );
}
