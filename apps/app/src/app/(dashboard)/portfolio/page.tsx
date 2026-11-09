import type { Metadata } from 'next';
import { HoldingsTable } from '@/components/investments/holdings-table';
import { LiveTicker } from '@/components/investments/live-ticker';
import { PerformanceChart } from '@/components/investments/performance-chart';
import { PortfolioAllocation } from '@/components/investments/portfolio-allocation';
import { Watchlist } from '@/components/investments/watchlist';

export const metadata: Metadata = {
  title: 'Portfolio & Investments | BudgetCap',
  description:
    'Track equities, ETFs, mutual funds, gold, and real-time market performance.',
};

export default function PortfolioPage() {
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 pt-0">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">
          Investments & Portfolio
        </h1>
        <p className="text-muted-foreground text-sm">
          Consolidated view of your investment holdings, asset diversification,
          and market watchlists.
        </p>
      </div>

      <LiveTicker />

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <PerformanceChart />
        </div>
        <div>
          <PortfolioAllocation />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2">
          <HoldingsTable />
        </div>
        <div>
          <Watchlist />
        </div>
      </div>
    </div>
  );
}
