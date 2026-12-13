import { useState, type FormEvent } from "react";
import { ArrowUp, Sparkles } from "lucide-react";
import { AssistantResult } from "../components/AssistantResult";
import { assistantApi } from "../lib/api";
import { humanizeError } from "../lib/format";
import type { AssistantResponse } from "../types";

const suggestedQuestions = [
  "How much did I spend on dining last month?",
  "Show my largest expenses this year",
  "Compare my income and expenses over the last six months",
];

export function AssistantPage() {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<AssistantResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function ask(event?: FormEvent<HTMLFormElement>, suggested?: string) {
    event?.preventDefault();
    const prompt = (suggested ?? question).trim();
    if (!prompt || busy) return;
    setQuestion(prompt);
    setBusy(true);
    setError("");
    try {
      setResult(await assistantApi.query(prompt));
    } catch (requestError) {
      setError(humanizeError(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1180px] space-y-5 pb-16 sm:space-y-6">
      <section className="mb-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="animate-rise">
          <span className="inline-flex rounded-full bg-dash-surface/75 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#1677ff] shadow-[0_3px_12px_rgba(15,23,42,.04)]">Ask your finances</span>
          <h1 className="mt-3 text-3xl font-bold tracking-[-0.06em] text-dash-ink sm:text-4xl">A better question, answered.</h1>
          <p className="mt-2 max-w-[60ch] text-sm leading-6 text-dash-muted">Ask in plain language. FinSight returns a concise answer and the data behind it.</p>
        </div>
      </section>

      <section className="dashboard-card rounded-dash-card border border-dash-line bg-dash-surface p-5 shadow-dash-card sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-full bg-[#1677ff] text-white shadow-[0_8px_24px_rgba(22,119,255,.28)]"><Sparkles size={18} /></span>
          <div><p className="font-bold text-dash-ink">What would you like to know?</p><p className="mt-0.5 text-xs text-dash-muted">Start broad, then follow the numbers.</p></div>
        </div>
        <form className="rounded-dash-tile border border-dash-line bg-dash-tile/55 p-2 focus-within:ring-2 focus-within:ring-[#1677ff]/20" onSubmit={(event) => void ask(event)}>
          <label className="sr-only" htmlFor="assistant-question">Ask about your finances</label>
          <textarea
            id="assistant-question"
            className="min-h-24 w-full resize-y border-0 bg-transparent px-3 py-3 text-sm leading-6 text-dash-ink outline-none placeholder:text-dash-label"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="For example, how much did I spend on groceries last month?"
          />
          <div className="flex flex-col-reverse justify-between gap-3 border-t border-dash-line pt-2 sm:flex-row sm:items-center">
            <p className="px-3 text-xs text-dash-muted">Answers are based on your account activity.</p>
            <button type="submit" className="inline-flex min-h-11 items-center gap-2 self-end rounded-full bg-[#1677ff] px-5 text-xs font-bold text-white shadow-[0_10px_24px_rgba(22,119,255,.24)] disabled:opacity-50" disabled={busy || !question.trim()}>{busy ? "Working…" : "Ask FinSight"} <ArrowUp size={14} /></button>
          </div>
        </form>
        <div className="mt-5 flex flex-wrap gap-2">
          {suggestedQuestions.map((suggestion, index) => (
            <button
              type="button"
              key={suggestion}
              onClick={() => void ask(undefined, suggestion)}
              disabled={busy}
              className="rounded-full border border-dash-line bg-dash-tile px-4 py-2.5 text-left text-xs text-dash-muted transition-all duration-300 hover:-translate-y-0.5 hover:border-[#1677ff]/30 hover:text-[#1677ff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1677ff]/40 disabled:opacity-50"
            >
              <span className="mr-2 font-mono text-[10px] text-[#1677ff]/70">0{index + 1}</span>{suggestion}
            </button>
          ))}
        </div>
      </section>

      {error && <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">{error}</div>}
      {busy && (
        <section aria-label="Assistant is working" className="panel-card space-y-4">
          <div className="skeleton h-4 w-32 rounded-full" />
          <div className="skeleton h-5 w-4/5 rounded-full" />
          <div className="skeleton h-5 w-3/5 rounded-full" />
        </section>
      )}
      {!busy && result && <AssistantResult result={result} />}
    </div>
  );
}
