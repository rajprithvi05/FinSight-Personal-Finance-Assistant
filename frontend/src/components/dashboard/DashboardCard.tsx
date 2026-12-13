import { useEffect, useId, useState, type ReactNode } from "react";
import { Expand, X } from "lucide-react";
import { IconButton } from "./DashboardPrimitives";

export function DashboardCard({
  title,
  titleLines,
  subtitle,
  actions,
  children,
  className = "",
  id,
}: {
  title: string;
  titleLines?: string[];
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  id?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const titleId = useId();

  useEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [expanded]);

  function content(isExpanded: boolean) {
    return (
      <article
        id={id}
        aria-labelledby={titleId}
        className={`dashboard-card flex min-w-0 flex-col gap-5 rounded-dash-card border border-dash-line bg-dash-surface p-5 shadow-dash-card sm:p-6 ${className} ${isExpanded ? "h-full overflow-y-auto" : ""}`}
      >
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id={titleId} className="text-xl font-bold leading-tight tracking-[-0.04em] text-dash-ink sm:text-[22px]">
              {titleLines ? titleLines.map((line) => <span className="block" key={line}>{line}</span>) : title}
            </h2>
            {subtitle && <p className="mt-1.5 text-xs leading-5 text-dash-muted">{subtitle}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {actions}
            {isExpanded ? (
              <IconButton label="Close expanded card" onClick={() => setExpanded(false)}>
                <X size={17} />
              </IconButton>
            ) : (
              <IconButton label={`Expand ${title}`} onClick={() => setExpanded(true)}>
                <Expand size={16} />
              </IconButton>
            )}
          </div>
        </header>
        {children}
      </article>
    );
  }

  return (
    <>
      {!expanded && content(false)}
      {expanded && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/45 p-3 backdrop-blur-sm sm:p-8" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setExpanded(false); }}>
          <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="h-full max-h-[92dvh] w-full max-w-6xl">
            {content(true)}
          </div>
        </div>
      )}
    </>
  );
}
