import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { DashboardGrid } from "../components/dashboard/DashboardGrid";
import { DashboardLayout } from "../components/dashboard/DashboardLayout";
import { DashboardSkeleton } from "../components/dashboard/DashboardSkeleton";
import { MonthlySpendingCard } from "../components/dashboard/MonthlySpendingCard";
import { NetWorthCashFlowCard } from "../components/dashboard/NetWorthCashFlowCard";
import { SavingsGoalsCard } from "../components/dashboard/SavingsGoalsCard";
import { SpendingTrendsCard } from "../components/dashboard/SpendingTrendsCard";
import { dashboardApi } from "../lib/api";
import { currentMonth, humanizeError, monthLabel } from "../lib/format";
import type {
  BudgetProgress,
  CategorySpend,
  DashboardSummary,
  MonthlyTrend,
  TopSpending,
} from "../types";

interface DashboardData {
  summary: DashboardSummary;
  spending: CategorySpend[];
  trend: MonthlyTrend[];
  topSpending: TopSpending[];
  budgets: BudgetProgress[];
}

export function DashboardPage() {
  const [month, setMonth] = useState(currentMonth());
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setData(null);
    Promise.all([
      dashboardApi.summary(month),
      dashboardApi.spending(month),
      dashboardApi.trend(),
      dashboardApi.topSpending(month),
      dashboardApi.budgets(month),
    ])
      .then(([summary, spending, trend, topSpending, budgets]) => {
        if (active) setData({ summary, spending, trend, topSpending, budgets });
      })
      .catch((requestError: unknown) => {
        if (active) setError(humanizeError(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [month, reloadCount]);

  const selectedLabel = monthLabel(month);

  return (
    <DashboardLayout>
      <div id="overview">
        <section className="mb-6 flex flex-col justify-between gap-4 sm:mb-8 sm:flex-row sm:items-end">
          <div className="animate-rise">
            <span className="inline-flex rounded-full bg-dash-surface/75 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#1677ff] shadow-[0_3px_12px_rgba(15,23,42,.04)]">Your money, at a glance</span>
            <h1 className="mt-3 text-3xl font-bold tracking-[-0.06em] text-dash-ink sm:text-4xl">Good to see you.</h1>
            <p className="mt-2 max-w-[60ch] text-sm leading-6 text-dash-muted">A steady look at what came in, what went out, and what you’re planning next.</p>
          </div>
          <p className="text-xs font-medium text-dash-muted">Reporting period <span className="ml-1 font-semibold text-dash-ink">{selectedLabel}</span></p>
        </section>

        {error && (
          <div role="alert" className="mb-5 flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="font-semibold">Dashboard data could not be loaded.</p><p className="mt-1 text-xs">{error}</p></div>
            <button type="button" className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-full border border-current px-4 text-xs font-semibold transition hover:bg-rose-100 dark:hover:bg-rose-900/40 sm:self-auto" onClick={() => setReloadCount((count) => count + 1)}>
              <RefreshCw size={14} /> Retry
            </button>
          </div>
        )}

        {loading ? (
          <DashboardSkeleton />
        ) : data ? (
          <DashboardGrid>
            <MonthlySpendingCard
              month={month}
              onMonthChange={setMonth}
              summary={data.summary}
              spending={data.spending}
              budgets={data.budgets}
              trend={data.trend}
            />
            <SavingsGoalsCard />
            <NetWorthCashFlowCard summary={data.summary} spending={data.spending} />
            <SpendingTrendsCard trend={data.trend} month={month} summaryExpense={data.summary.expense} />
          </DashboardGrid>
        ) : (
          <div role="status" className="grid min-h-48 place-items-center rounded-dash-card border border-dash-line bg-dash-surface px-6 text-center shadow-dash-card">
            <div><p className="font-semibold text-dash-ink">Your dashboard is unavailable.</p><p className="mt-2 text-sm text-dash-muted">Use Retry above to request the latest data again.</p></div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
