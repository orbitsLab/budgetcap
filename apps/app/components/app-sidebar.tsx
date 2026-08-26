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
  BitcoinIcon,
  ChartAreaIcon,
  CreditCardIcon,
  LandmarkIcon,
  LayoutDashboardIcon,
  LifeBuoyIcon,
  LogInIcon,
  SendIcon,
  SettingsIcon,
  TargetIcon,
  TrendingUpIcon,
  UserPlusIcon,
  WalletIcon,
} from '@budgetcap/ui/icons';
import Link from 'next/link';
import { NavMain } from './nav-main';
import { NavSecondary } from './nav-secondary';
import { NavUser } from './nev-user';

const data = {
  user: {
    name: 'Abderrahim G.',
    email: 'abderrahim@fintech.com',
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
    { title: 'Transfers', url: '/transfers', icon: <SendIcon /> },
    { title: 'Investments', url: '/investments', icon: <TrendingUpIcon /> },
    { title: 'Crypto', url: '/crypto', icon: <BitcoinIcon /> },
  ],
  navInsights: [
    { title: 'Analytics', url: '/analytics', icon: <ChartAreaIcon /> },
    { title: 'Budgets', url: '/budgets', icon: <TargetIcon /> },
  ],
  navAuth: [
    { title: 'Sign In', url: '/sign-in', icon: <LogInIcon /> },
    { title: 'Sign Up', url: '/sign-up', icon: <UserPlusIcon /> },
  ],
  navSecondary: [
    { title: 'Notifications', url: '/notifications', icon: <BellIcon /> },
    { title: 'Settings', url: '/settings', icon: <SettingsIcon /> },
    { title: 'Help & Support', url: '/support', icon: <LifeBuoyIcon /> },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" render={<Link href="/dashboard" />}>
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
                <LandmarkIcon className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">Shadcn Fintech</span>
                <span className="truncate text-xs text-muted-foreground">
                  Finance Dashboard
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
        <NavMain items={data.navAuth} label="Auth" />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  );
}
