import { DashboardCard } from "./DashboardCard";
import { DashboardGrid } from "./DashboardGrid";

function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-shimmer rounded-dash-tile bg-dash-tile ${className}`} />;
}

export function DashboardSkeleton() {
  return (
    <DashboardGrid>
      <DashboardCard title="Monthly Spending vs Budget" className="xl:col-span-2">
        <div className="grid gap-5 md:grid-cols-[1fr_0.85fr]">
          <div className="space-y-5"><SkeletonBlock className="h-14 w-52" /><SkeletonBlock className="h-12 w-64" /><SkeletonBlock className="h-20" /></div>
          <SkeletonBlock className="h-52" />
        </div>
      </DashboardCard>
      <DashboardCard title="Savings Goals">
        <SkeletonBlock className="h-12" /><SkeletonBlock className="h-16" /><SkeletonBlock className="h-20" />
      </DashboardCard>
      <DashboardCard title="Net Worth & Cash Flow Analysis" className="xl:col-start-3 xl:row-span-2 xl:row-start-1">
        <SkeletonBlock className="h-10" /><SkeletonBlock className="h-32" /><SkeletonBlock className="h-32" />
      </DashboardCard>
      <DashboardCard title="Monthly Spending & Category Trends" className="xl:col-span-2">
        <SkeletonBlock className="h-12 w-60" /><SkeletonBlock className="h-64" />
      </DashboardCard>
    </DashboardGrid>
  );
}
