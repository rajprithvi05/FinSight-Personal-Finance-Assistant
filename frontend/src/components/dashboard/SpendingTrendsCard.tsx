import { useEffect, useId, useMemo, useState } from "react";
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
import type { RectangleProps } from "recharts";
import type { MonthlyTrend } from "../../types";
import { dashboardMockData } from "../../mocks/dashboard";
import { formatCurrency } from "../../lib/format";
import { DashboardCard } from "./DashboardCard";
import { DeltaBadge, KpiNumber, PillSelect } from "./DashboardPrimitives";

function HatchedBar(props: RectangleProps) {
  const { x = 0, y = 0, width = 0, height = 0, fill = "#cfe0f8" } = props;
  if (!width || !height) return null;
  const radius = Math.min(7, width / 2);
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx={radius} fill={fill} />
      <line x1={x} x2={x + width} y1={y} y2={y} stroke="#1677ff" strokeWidth="2" />
    </g>
  );
}

export function SpendingTrendsCard({
  trend,
  month,
  summaryExpense,
}: {
  trend: MonthlyTrend[];
  month: string;
  summaryExpense: number;
}) {
  const [year, setYear] = useState(String(Number(month.slice(0, 4)) || new Date().getFullYear()));
  const gradientId = useId().replace(/:/g, "");
  useEffect(() => {
    setYear(String(Number(month.slice(0, 4)) || new Date().getFullYear()));
  }, [month]);

  const chartData = useMemo(() => {
    return dashboardMockData.monthlySpending.map((sample, index) => {
      const monthKey = `${year}-${String(index + 1).padStart(2, "0")}`;
      const live = trend.find((item) => item.month.startsWith(monthKey));
      return {
        ...sample,
        amount: live?.expense ?? sample.amount,
        isSample: !live,
      };
    });
  }, [trend, year]);

  const selectedIndex = Number(month.slice(5, 7)) - 1;
  const selectedData = chartData[selectedIndex] ?? chartData[0];
  const chartMax = Math.max(...chartData.map((item) => item.amount), 1);
  const selectedMonthKey = `${year}-${String(selectedIndex + 1).padStart(2, "0")}`;
  const value = selectedMonthKey === month && selectedData?.isSample ? summaryExpense : selectedData?.amount;
  const previousMonthDate = new Date(Number(year), selectedIndex - 1, 1);
  const previousKey = `${previousMonthDate.getFullYear()}-${String(previousMonthDate.getMonth() + 1).padStart(2, "0")}`;
  const previousLive = trend.find((item) => {
    return item.month.startsWith(previousKey);
  });
  const delta = previousLive && previousLive.expense > 0 && !selectedData?.isSample
    ? ((Number(value) - previousLive.expense) / previousLive.expense) * 100
    : null;

  return (
    <DashboardCard
      title="Monthly Spending & Category Trends"
      subtitle="Live months are shown where available; remaining months are sample previews"
      className="xl:col-span-3"
      id="spending-trends"
      actions={
        <span className="flex items-center gap-1.5">
          <PillSelect
            value={year}
            label="Trend chart year"
            options={[
              { value: String(Number(month.slice(0, 4))), label: String(Number(month.slice(0, 4))) },
              { value: String((Number(month.slice(0, 4)) || new Date().getFullYear()) - 1), label: String((Number(month.slice(0, 4)) || new Date().getFullYear()) - 1) },
            ]}
            onChange={setYear}
          />
        </span>
      }
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <KpiNumber value={Number(value) || 0} />
            {selectedData?.isSample && <span className="rounded-full bg-dash-tile px-2.5 py-1 text-[10px] font-semibold text-dash-muted">Sample month</span>}
          </div>
          <div className="mt-3"><DeltaBadge value={delta} invert /></div>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-dash-muted">
          <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full bg-[#f472b6]" />Live / sample</span>
          <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full border border-blue-300 bg-[repeating-linear-gradient(45deg,#cfe0f8,#cfe0f8_3px,#7ea7da_3px,#7ea7da_4px)]" />Sample</span>
        </div>
      </div>

      <div className="h-[250px] min-w-0 sm:h-[285px]" role="img" aria-label={`Monthly spending chart for ${year}; some values are sample previews`}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 4, left: -15, bottom: 0 }}>
            <defs>
              <linearGradient id={`${gradientId}-pink`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#f472b6" /><stop offset="100%" stopColor="#fbcfe8" />
              </linearGradient>
              <linearGradient id={`${gradientId}-blue`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#7dd3fc" /><stop offset="100%" stopColor="#c4b5fd" />
              </linearGradient>
              <linearGradient id={`${gradientId}-lavender`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#c4b5fd" /><stop offset="100%" stopColor="#ddd6fe" />
              </linearGradient>
              <pattern id={`${gradientId}-hatch`} patternTransform="rotate(45)" width="7" height="7" patternUnits="userSpaceOnUse">
                <rect width="7" height="7" fill="#cfe0f8" />
                <line x1="0" y1="0" x2="0" y2="7" stroke="#7ea7da" strokeWidth="2" />
              </pattern>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--dash-line)" strokeDasharray="3 5" />
            <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: "var(--dash-muted)", fontSize: 10 }} />
            <YAxis
              domain={[0, chartMax]}
              ticks={[0, chartMax * 0.2, chartMax * 0.4, chartMax * 0.6, chartMax * 0.8, chartMax]}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--dash-label)", fontSize: 9 }}
              tickFormatter={(tick: number) => `${Math.round((tick / chartMax) * 100)}%`}
            />
            <Tooltip
              formatter={(amount, _name, item) => [formatCurrency(Number(amount)), item.payload.isSample ? "Sample spending" : "Recorded spending"]}
              contentStyle={{ border: "1px solid var(--dash-line)", borderRadius: 12, background: "var(--dash-surface)", color: "var(--dash-ink)" }}
            />
            <Bar dataKey="amount" radius={[7, 7, 0, 0]} shape={<HatchedBar />} isAnimationActive animationDuration={600}>
              {chartData.map((item) => (
                <Cell
                  key={item.month}
                  fill={item.isSample ? `url(#${gradientId}-hatch)` : item.tone === "pink" ? `url(#${gradientId}-pink)` : item.tone === "lavender" ? `url(#${gradientId}-lavender)` : `url(#${gradientId}-blue)`}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </DashboardCard>
  );
}
