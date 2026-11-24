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
  ChartAreaIcon,
  Coins,
  CreditCardIcon,
  LayoutDashboardIcon,
  MailIcon,
  SendIcon,
  TargetIcon,
  WalletIcon,
} from '@budgetcap/ui/icons';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getStoredUser } from '@/lib/auth-client';
import { NavMain } from './nav-main';
import { NavUser } from './nev-user';

const fallbackUser = {
  name: 'BudgetCap user',
  email: '',
};

const data = {
  navDaily: [
    { title: 'Overview', url: '/dashboard', icon: <LayoutDashboardIcon /> },
  ],
  navMoney: [
    { title: 'Accounts', url: '/accounts', icon: <WalletIcon /> },
    {
      title: 'Transactions',
      url: '/transactions',
      icon: <ArrowLeftRightIcon />,
    },
    {
      title: 'Transfers',
      url: '/transfers',
      icon: <SendIcon />,
    },
    { title: 'Budget', url: '/budget', icon: <Coins /> },
    { title: 'Envelopes', url: '/envelopes', icon: <MailIcon /> },
    { title: 'Goals', url: '/goals', icon: <TargetIcon /> },
  ],
  navCredit: [
    { title: 'Credit cards', url: '/cards', icon: <CreditCardIcon /> },
  ],
  navInsights: [
    { title: 'Analytics', url: '/analytics', icon: <ChartAreaIcon /> },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const [user, setUser] = useState(fallbackUser);

  useEffect(() => {
    function syncUser() {
      const stored = getStoredUser();
      if (stored) {
        setUser({
          name: stored.name || stored.email.split('@')[0],
          email: stored.email,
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
      <SidebarHeader className="gap-2.5">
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
                  Envelope budgeting
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navDaily} label="Overview" />
        <NavMain items={data.navMoney} label="Money" />
        <NavMain items={data.navCredit} label="Credit" />
        <NavMain items={data.navInsights} label="Insights" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  );
}
