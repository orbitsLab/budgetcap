import type { Metadata } from 'next';
import { AiInsights } from '@/components/analytics/ai-insights';
import { CategoryDonut } from '@/components/analytics/category-donut';
import { MonthComparison } from '@/components/analytics/month-comparison';
import { RecurringDetector } from '@/components/analytics/recurring-detector';
import { SpendingHeatmap } from '@/components/analytics/spending-heatmap';

export const metadata: Metadata = {
  title: 'Analytics & Insights | BudgetCap',
  description:
    'Deep spending breakdown, recurring charges detector, and AI financial recommendations.',
};

export default function AnalyticsPage() {
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 pt-0">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">
          Analytics & Insights
        </h1>
        <p className="text-muted-foreground text-sm">
          Understand where your money flows with intelligent spending detection
          and automated insights.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SpendingHeatmap />
        </div>
        <div>
          <CategoryDonut />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <MonthComparison />
        </div>
        <div>
          <RecurringDetector />
        </div>
      </div>

      <div>
        <AiInsights />
      </div>
    </div>
  );
}
