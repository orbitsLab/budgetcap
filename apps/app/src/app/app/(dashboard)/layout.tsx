import { Separator } from '@budgetcap/ui/components/separator';
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@budgetcap/ui/components/sidebar';
import { AppSidebar } from '@/components/app-sidebar';
import {
  CommandPalette,
  CommandPaletteTrigger,
} from '@/components/command-palette';
import { DynamicBreadcrumb } from '@/components/dynamic-breadcrumb';
import {
  LogTransactionDialog,
  LogTransactionTrigger,
} from '@/components/log-transaction-dialog';
import { CurrencySync } from '@/components/providers/currency-sync';
import { SessionSync } from '@/components/providers/session-sync';
import { ThemeToggle } from '@/components/theme-toggle';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <SessionSync />
      <CurrencySync>
        <AppSidebar />
        {/* min-w-0 lets the page shrink beside the sidebar rather than overflow. */}
        <SidebarInset className="min-w-0">
          <header className="flex h-14 shrink-0 items-center gap-2 border-b">
            <div className="flex items-center gap-2 px-4">
              <SidebarTrigger className="-ml-1" />
              <Separator
                orientation="vertical"
                className="mr-2 data-vertical:h-4 data-vertical:self-auto"
              />
              <DynamicBreadcrumb />
            </div>
            <div className="ml-auto flex items-center gap-2 pr-4">
              <LogTransactionTrigger />
              <CommandPaletteTrigger />
              <ThemeToggle />
            </div>
          </header>
          <CommandPalette />
          <LogTransactionDialog />
          <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col p-4 md:p-6">
            {children}
          </main>
        </SidebarInset>
      </CurrencySync>
    </SidebarProvider>
  );
}
