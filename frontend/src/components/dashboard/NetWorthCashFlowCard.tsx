import { useId, useState } from "react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { Ellipsis } from "lucide-react";
import type { CategorySpend, DashboardSummary } from "../../types";
import { dashboardMockData } from "../../mocks/dashboard";
import { formatCurrency } from "../../lib/format";
import { DashboardCard } from "./DashboardCard";
import { IconButton } from "./DashboardPrimitives";

const cashFlowMix = [
  { label: "Needs", percent: 50, color: "#fdba74" },
  { label: "Savings", percent: 20, color: "#c4b5fd" },
  { label: "Wants", percent: 17, color: "#7dd3fc" },
  { label: "Other", percent: 13, color: "#171a21" },
];

export function NetWorthCashFlowCard({
  summary,
  spending,
}: {
  summary: DashboardSummary;
  spending: CategorySpend[];
}) {
  const patternId = useId().replace(/:/g, "");
  const [menuOpen, setMenuOpen] = useState(false);
  const savingsRate = summary.income > 0 ? ((summary.income - summary.expense) / summary.income) * 100 : 0;
  const projectedSavings = Math.max(0, summary.balance * 12);
  const categories = spending.slice(0, 3);
  const categoryTotal = categories.reduce((total, item) => total + item.amount, 0);

  return (
    <DashboardCard
      title="Net Worth & Cash Flow Analysis"
      titleLines={["Net Worth & Cash", "Flow Analysis"]}
      className="xl:col-start-4 xl:row-span-2 xl:row-start-1"
      id="net-worth"
      actions={
        <div className="relative">
          <IconButton label="Net worth card options" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}><Ellipsis size={17} /></IconButton>
          {menuOpen && <p className="absolute right-0 top-12 z-20 w-52 rounded-2xl border border-dash-line bg-dash-surface p-3 text-xs leading-5 text-dash-muted shadow-dash-card">Cash-flow mix and net-worth estimate are sample previews.</p>}
        </div>
      }
    >
      <div>
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-dash-label">Sample cash flow mix</p>
        <div className="flex h-3.5 overflow-hidden rounded-full bg-dash-tile" role="img" aria-label="Sample cash flow mix: 50 percent needs, 20 percent savings, 17 percent wants, and 13 percent other">
          {cashFlowMix.map((segment) => <span key={segment.label} style={{ width: `${segment.percent}%`, backgroundColor: segment.color }} />)}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2">
          {cashFlowMix.slice(0, 3).map((segment) => (
            <div className="min-w-0 border-l-2 pl-2" style={{ borderColor: segment.color }} key={segment.label}>
              <p className="font-mono text-sm font-bold tabular-nums text-dash-ink">{segment.percent}%</p>
              <p className="truncate text-[10px] text-dash-muted">{segment.label}</p>
            </div>
          ))}
        </div>
      </div>

      <dl className="space-y-3 border-y border-dash-line py-4">
        {[
          ["Total Income", summary.income],
          ["Total Expenses", summary.expense],
          ["Savings Rate", savingsRate, true],
          ["Net Cash Flow", summary.balance],
        ].map(([label, amount, isRate]) => (
          <div className="flex items-center justify-between gap-3 text-sm" key={String(label)}>
            <dt className="text-dash-muted">{label}</dt>
            <dd className="font-mono font-semibold tabular-nums text-dash-ink">{isRate ? `${Number(amount).toFixed(1)}%` : formatCurrency(Number(amount))}</dd>
          </div>
        ))}
      </dl>

      <section className="rounded-dash-tile bg-dash-tile p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold text-dash-muted">Projected Savings</p>
            <p className="mt-2 font-mono text-2xl font-bold tracking-tight tabular-nums text-dash-ink">{formatCurrency(projectedSavings)}</p>
          </div>
          <span className="rounded-full bg-white/70 px-2.5 py-1 text-[10px] font-bold text-dash-positive">↑ 3.5% sample</span>
        </div>
        <p className="mt-2 text-[10px] leading-4 text-dash-muted">12× this month's net cash flow; projection, not a balance.</p>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-dash-ink">Top 3 Spending Categories</h3>
          <span className="text-[10px] text-dash-label">Live data</span>
        </div>
        {categories.length ? (
          <>
            <div className="relative h-[144px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <defs>
                    <pattern id={patternId} patternTransform="rotate(45)" width="7" height="7" patternUnits="userSpaceOnUse">
                      <rect width="7" height="7" fill="#cfe0f8" />
                      <line x1="0" y1="0" x2="0" y2="7" stroke="#7ea7da" strokeWidth="2" />
                    </pattern>
                  </defs>
                  <Pie data={categories} dataKey="amount" nameKey="categoryName" innerRadius={45} outerRadius={62} paddingAngle={3} stroke="none" isAnimationActive animationDuration={600}>
                    {categories.map((item, index) => <Cell key={item.categoryId} fill={index === 0 ? `url(#${patternId})` : index === 1 ? "#7dd3fc" : "#c4b5fd"} />)}
                  </Pie>
                  <Tooltip formatter={(value) => [formatCurrency(Number(value)), "Spent"]} contentStyle={{ border: "1px solid var(--dash-line)", borderRadius: 12, background: "var(--dash-surface)", color: "var(--dash-ink)" }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
                <span><span className="block text-[9px] text-dash-muted">Total</span><strong className="font-mono text-xs tabular-nums text-dash-ink">{formatCurrency(categoryTotal)}</strong></span>
              </div>
            </div>
            <ul className="space-y-2">
              {categories.map((item, index) => (
                <li className="flex items-center justify-between gap-2 text-[11px]" key={item.categoryId}>
                  <span className="flex min-w-0 items-center gap-2 text-dash-muted"><span className={`h-2.5 w-2.5 shrink-0 rounded-full ${index === 0 ? "bg-[#cfe0f8] ring-1 ring-[#7ea7da]" : index === 1 ? "bg-[#7dd3fc]" : "bg-[#c4b5fd]"}`} /><span className="truncate">{item.categoryName}</span></span>
                  <span className="font-mono tabular-nums text-dash-ink">{formatCurrency(item.amount)}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="grid min-h-32 place-items-center rounded-2xl border border-dashed border-dash-line px-4 text-center text-xs text-dash-muted">Category spending will appear here when transactions are recorded.</div>
        )}
      </section>

      <section className="rounded-dash-tile bg-dash-tile p-4">
        <div className="flex items-center justify-between gap-2">
          <div><p className="text-[11px] font-semibold text-dash-muted">Net worth estimate</p><p className="text-[10px] text-dash-label">Sample preview — not connected to account balances</p></div>
          <p className="font-mono text-lg font-bold tabular-nums text-dash-ink">{formatCurrency(dashboardMockData.netWorthEstimate)}</p>
        </div>
      </section>
    </DashboardCard>
  );
}
