import { useId, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CalendarDays, Clock3, EllipsisVertical, Filter, SlidersHorizontal } from "lucide-react";
import type { RectangleProps } from "recharts";
import { formatCurrency } from "../../lib/format";
import type { BudgetProgress, CategorySpend, DashboardSummary, MonthlyTrend } from "../../types";
import { dashboardMockData } from "../../mocks/dashboard";
import { DashboardCard } from "./DashboardCard";
import { DeltaBadge, IconButton, KpiNumber, PillSelect } from "./DashboardPrimitives";

function CappedBar(props: RectangleProps) {
  const { x = 0, y = 0, width = 0, height = 0, fill = "#cfe0f8" } = props;
  if (!width || !height) return null;
  const radius = Math.min(8, width / 2);
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={radius} fill={fill} />
      <line x1={x} x2={x + width} y1={y} y2={y} stroke="#1677ff" strokeWidth="2" />
    </g>
  );
}

export function MonthlySpendingCard({
  month,
  onMonthChange,
  summary,
  spending,
  budgets,
  trend,
}: {
  month: string;
  onMonthChange: (month: string) => void;
  summary: DashboardSummary;
  spending: CategorySpend[];
  budgets: BudgetProgress[];
  trend: MonthlyTrend[];
}) {
  const [account, setAccount] = useState("all");
  const [category, setCategory] = useState("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const gradientId = useId().replace(/:/g, "");

  const accountData = useMemo(() => {
    const samples = dashboardMockData.accountSpending;
    return account === "all" ? samples : samples.filter((entry) => entry.account === account);
  }, [account]);
  const selectedSpend = spending.find((item) => String(item.categoryId) === category);
  const selectedBudget = budgets.find((item) => String(item.categoryId) === category);
  const displayedSpend = category === "all" ? summary.expense : selectedSpend?.amount ?? 0;
  const displayedBudget = category === "all"
    ? budgets.reduce((total, item) => total + item.amount, 0)
    : selectedBudget?.amount ?? 0;

  const currentTrendIndex = trend.findIndex((item) => item.month.startsWith(month));
  const currentExpense = currentTrendIndex >= 0 ? trend[currentTrendIndex].expense : summary.expense;
  const previousExpense = currentTrendIndex > 0 ? trend[currentTrendIndex - 1].expense : undefined;
  const delta = previousExpense && previousExpense > 0
    ? ((currentExpense - previousExpense) / previousExpense) * 100
    : null;

  return (
    <DashboardCard
      title="Monthly Spending vs Budget"
      subtitle="Live totals from your transactions and budgets"
      className="xl:col-span-2"
      id="monthly-spending"
      actions={
        <>
          <PillSelect
            value={account}
            label="Spending account preview"
            options={[
              { value: "all", label: "All" },
              ...dashboardMockData.accountSpending.map((item) => ({ value: item.account, label: item.account })),
            ]}
            onChange={setAccount}
            className="hidden sm:inline-flex"
          />
          <div className="relative">
            <IconButton label="More spending card options" onClick={() => setMenuOpen((open) => !open)}>
              <EllipsisVertical size={17} />
            </IconButton>
            {menuOpen && (
              <div className="absolute right-0 top-12 z-20 w-52 rounded-2xl border border-dash-line bg-dash-surface p-3 text-xs text-dash-muted shadow-dash-card">
                Account chart values are sample previews.
              </div>
            )}
          </div>
          <IconButton label={filterOpen ? "Close spending filters" : "Filter spending"} onClick={() => setFilterOpen((open) => !open)}>
            <Filter size={16} />
          </IconButton>
        </>
      }
    >
      <div className="grid min-w-0 gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-dash-label">
                {category === "all" ? "Total spent" : selectedSpend?.categoryName ?? "Category spend"}
              </p>
              <KpiNumber value={displayedSpend} />
              <div className="mt-3"><DeltaBadge value={delta} invert /></div>
            </div>
            <div className="rounded-full bg-dash-tile px-3 py-1.5 text-[11px] font-semibold text-dash-muted">
              Budget {formatCurrency(displayedBudget)}
            </div>
          </div>

          <label className="relative mt-5 flex min-h-[72px] cursor-pointer items-center gap-3 rounded-dash-tile bg-dash-tile px-4 py-3 transition hover:bg-dash-tile/80">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-dash-ink text-white"><Clock3 size={17} /></span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-medium text-dash-muted">Period</span>
              <span className="block text-sm font-bold text-dash-ink">01 {new Date(`${month}-01T12:00:00`).toLocaleDateString(undefined, { month: "short", timeZone: "UTC" })} - {new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()} {new Date(`${month}-01T12:00:00`).toLocaleDateString(undefined, { month: "short", year: "numeric", timeZone: "UTC" })}</span>
            </span>
            <CalendarDays aria-hidden="true" size={17} className="text-dash-muted" />
            <input
              aria-label="Reporting month"
              type="month"
              value={month}
              onChange={(event) => {
                if (event.target.value) onMonthChange(event.target.value);
              }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>

          {filterOpen && (
            <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border border-dash-line p-3">
              <SlidersHorizontal aria-hidden="true" size={16} className="text-dash-muted" />
              <PillSelect
                value={category}
                label="Filter spending by category"
                options={[
                  { value: "all", label: "All categories" },
                  ...spending.map((item) => ({ value: String(item.categoryId), label: item.categoryName })),
                ]}
                onChange={setCategory}
              />
            </div>
          )}
        </div>

        <div id="accounts" className="rounded-2xl border border-dash-line bg-dash-surface p-3 sm:p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-dash-ink">Spending by Account</h3>
              <p className="text-[10px] text-dash-label">Sample account breakdown</p>
            </div>
            <span className="rounded-full bg-dash-tile px-2.5 py-1 text-[10px] font-semibold text-dash-muted">Preview</span>
          </div>
          <div className="h-[178px] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={accountData} margin={{ top: 8, right: 2, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id={`${gradientId}-pink`} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#f472b6" /><stop offset="100%" stopColor="#fbcfe8" />
                  </linearGradient>
                  <linearGradient id={`${gradientId}-blue`} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#c4b5fd" /><stop offset="100%" stopColor="#cfe0f8" />
                  </linearGradient>
                  <linearGradient id={`${gradientId}-sky`} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#7dd3fc" /><stop offset="100%" stopColor="#bae6fd" />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--dash-line)" strokeDasharray="3 5" />
                <XAxis dataKey="account" tickLine={false} axisLine={false} tick={{ fill: "var(--dash-muted)", fontSize: 9 }} interval={0} />
                <YAxis hide domain={[0, "dataMax + 100"]} />
                <Tooltip formatter={(value) => [formatCurrency(Number(value)), "Sample spending"]} contentStyle={{ border: "1px solid var(--dash-line)", borderRadius: 12, background: "var(--dash-surface)", color: "var(--dash-ink)" }} />
                <Bar dataKey="amount" radius={[8, 8, 0, 0]} shape={<CappedBar />} isAnimationActive animationDuration={600}>
                  {accountData.map((item) => <Cell key={item.account} fill={`url(#${gradientId}-${item.tone})`} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </DashboardCard>
  );
}
