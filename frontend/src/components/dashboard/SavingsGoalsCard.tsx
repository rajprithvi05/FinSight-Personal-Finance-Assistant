import { useState } from "react";
import { CalendarDays, ChevronsRight, Crosshair, PiggyBank, Target } from "lucide-react";
import { dashboardMockData } from "../../mocks/dashboard";
import { DashboardCard } from "./DashboardCard";
import { PillSelect, SegmentedProgress } from "./DashboardPrimitives";

const rangeOptions = [
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
];

export function SavingsGoalsCard() {
  const [range, setRange] = useState("week");
  const [showProjection, setShowProjection] = useState(false);
  const progress = range === "week" ? 62 : 54;

  return (
    <DashboardCard
      title="Savings Goals"
      subtitle="Planning metrics are sample previews"
      id="savings-goals"
      actions={
        <span className="flex items-center gap-1">
          <CalendarDays aria-hidden="true" size={14} className="text-dash-muted" />
          <PillSelect value={range} label="Savings progress period" options={rangeOptions} onChange={setRange} />
        </span>
      }
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-dash-ink">Savings Rate Goal</p>
          <p className="mt-1 text-[11px] text-dash-muted">Sample goal progress</p>
        </div>
        <span className="rounded-full bg-dash-tile px-3 py-1.5 font-mono text-xs font-semibold tabular-nums text-dash-ink">{progress}%</span>
      </div>
      <SegmentedProgress value={progress} target={100} />
      <div className="flex justify-between text-[10px] font-medium text-dash-label"><span>0%</span><span>25%</span><span>75%</span><span>100%</span></div>

      <div className="grid gap-2.5 sm:grid-cols-3">
        <article className="rounded-dash-tile bg-dash-tile p-3">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-dash-surface text-[#1677ff]"><Target size={16} /></span>
          <p className="mt-2 text-[11px] text-dash-muted">Goals Hit</p>
          <p className="mt-0.5 text-sm font-bold text-dash-ink">{dashboardMockData.goalsHit.complete}/{dashboardMockData.goalsHit.total}</p>
        </article>
        <article className="rounded-dash-tile bg-dash-tile p-3">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-dash-surface text-[#1677ff]"><Crosshair size={16} /></span>
          <p className="mt-2 text-[11px] text-dash-muted">Budgets Met</p>
          <p className="mt-0.5 text-sm font-bold text-dash-ink">{dashboardMockData.budgetsMet.complete}/{dashboardMockData.budgetsMet.total}</p>
        </article>
        <article className="rounded-dash-tile bg-dash-tile p-3">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-dash-surface text-[#1677ff]"><PiggyBank size={16} /></span>
          <p className="mt-2 text-[11px] text-dash-muted">Avg. Monthly Savings</p>
          <button type="button" aria-expanded={showProjection} onClick={() => setShowProjection((visible) => !visible)} className="mt-2 inline-flex min-h-8 items-center gap-1.5 rounded-full bg-dash-ink px-3 text-[11px] font-semibold text-white transition hover:bg-[#252a35] focus-visible:ring-2 focus-visible:ring-dash-accent/50">
            $1,240 <ChevronsRight aria-hidden="true" size={14} />
          </button>
          {showProjection && <p className="mt-1 text-[9px] leading-3 text-dash-muted">Sample estimate</p>}
        </article>
      </div>
      <p className="text-[10px] leading-4 text-dash-label">Sample values only — connect a goals endpoint to personalize this card.</p>
    </DashboardCard>
  );
}
