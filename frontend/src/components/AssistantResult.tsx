import type { AssistantResponse } from "../types";

function displayValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function AssistantResult({ result }: { result: AssistantResponse }) {
  return (
    <section aria-label="Assistant response" className="space-y-5">
      <div className="dashboard-card rounded-dash-card border border-dash-line bg-dash-surface p-5 shadow-dash-card md:p-6">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#1677ff]">FinSight answer</p>
        <p className="whitespace-pre-wrap leading-7 text-dash-ink">{result.answer}</p>
      </div>
      <details className="group rounded-dash-card border border-dash-line bg-dash-surface shadow-dash-card">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 text-sm font-bold text-dash-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1677ff]/50">
          <span>View query and results</span>
          <span aria-hidden="true" className="text-[#1677ff] transition-transform duration-300 group-open:rotate-180">⌄</span>
        </summary>
        <div className="space-y-4 border-t border-dash-line p-5">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">Generated SQL</p>
            <pre className="overflow-x-auto rounded-dash-tile bg-[#0b0b0d] p-4 text-xs leading-6 text-blue-100">
              <code>{result.sql}</code>
            </pre>
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
              Result · {result.rows.length} {result.rows.length === 1 ? "row" : "rows"}
            </p>
            {result.columns.length > 0 ? (
              <div className="overflow-x-auto rounded-dash-tile border border-dash-line">
                <table className="w-full min-w-max text-left text-sm">
                  <thead className="bg-dash-tile/70 text-xs uppercase tracking-wide text-dash-muted">
                    <tr>{result.columns.map((column) => <th className="px-4 py-3 font-semibold" key={column}>{column}</th>)}</tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {result.rows.map((row, rowIndex) => (
                      <tr key={rowIndex}>
                        {result.columns.map((column, columnIndex) => {
                          const value = Array.isArray(row) ? row[columnIndex] : row[column];
                          return <td className="px-4 py-3 text-ink" key={column}>{displayValue(value)}</td>;
                        })}
                      </tr>
                    ))}
                    {result.rows.length === 0 && (
                      <tr><td className="px-4 py-5 text-muted" colSpan={result.columns.length}>The query returned no rows.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="rounded-xl bg-canvas px-4 py-3 text-sm text-muted">No tabular results were returned.</p>
            )}
          </div>
        </div>
      </details>
    </section>
  );
}
