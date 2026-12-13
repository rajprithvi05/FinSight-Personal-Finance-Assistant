import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronDown } from "lucide-react";
import { formatCurrency } from "../../lib/format";

export function IconButton({
  label,
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border border-dash-line bg-dash-surface text-dash-muted transition hover:bg-dash-tile hover:text-dash-ink focus-visible:ring-2 focus-visible:ring-dash-accent/50 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function KpiNumber({
  value,
  currency = "USD",
  className = "",
}: {
  value: number;
  currency?: string;
  className?: string;
}) {
  return (
    <p className={`font-mono text-4xl font-bold leading-none tracking-[-0.065em] tabular-nums text-dash-ink sm:text-5xl ${className}`}>
      {formatCurrency(value, currency)}
    </p>
  );
}

export function DeltaBadge({
  value,
  suffix = "vs last month",
  invert = false,
}: {
  value: number | null;
  suffix?: string;
  invert?: boolean;
}) {
  if (value === null || !Number.isFinite(value)) {
    return <span className="text-sm text-dash-muted">Comparison unavailable</span>;
  }
  const increased = value >= 0;
  const favorable = invert ? !increased : increased;
  const Icon = increased ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-1 text-sm font-semibold ${favorable ? "text-dash-positive" : "text-dash-negative"}`}>
      <Icon aria-hidden="true" size={16} strokeWidth={2.5} />
      {Math.abs(value).toFixed(1)}% <span className="font-normal text-dash-muted">{suffix}</span>
    </span>
  );
}

export function PillSelect({
  value,
  label,
  options,
  onChange,
  className = "",
}: {
  value: string;
  label: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <span className={`relative inline-flex items-center ${className}`}>
      <select
        aria-label={label}
        className="h-10 appearance-none rounded-full border border-dash-line bg-dash-surface pl-4 pr-9 text-xs font-semibold text-dash-ink outline-none transition hover:bg-dash-tile focus-visible:ring-2 focus-visible:ring-dash-accent/50"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => <option value={option.value} key={option.value}>{option.label}</option>)}
      </select>
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-3 text-dash-muted" size={14} />
    </span>
  );
}

export function SegmentedProgress({
  value,
  target,
}: {
  value: number;
  target: number;
}) {
  const progress = target > 0 ? Math.max(0, Math.min(100, (value / target) * 100)) : 0;
  return (
    <div
      className="relative h-3 overflow-hidden rounded-full bg-dash-tile"
      role="progressbar"
      aria-label="Savings rate goal progress"
      aria-valuenow={Math.round(progress)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="absolute inset-y-0 left-0 flex w-full gap-1 p-0.5">
        <span className="flex-1 rounded-full bg-[#c4b5fd]" />
        <span className="flex-1 rounded-full bg-[#b9c9f5]" />
        <span className="flex-1 rounded-full bg-[#a9d8f1]" />
      </div>
      <span className="absolute inset-y-0 left-0 rounded-full bg-dash-accent/25 transition-[width] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]" style={{ width: `${progress}%` }} />
      <span className="absolute -top-0.5 h-4 w-1 rounded-full bg-dash-accent" style={{ left: `calc(${progress}% - 2px)` }} />
    </div>
  );
}
