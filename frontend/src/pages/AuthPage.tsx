import { useState } from "react";
import { Navigate } from "react-router-dom";
import { AuthForm } from "../components/AuthForm";
import { useAuth } from "../context/AuthContext";
import { humanizeError } from "../lib/format";
import { Hexagon, LockKeyhole } from "lucide-react";

export function AuthPage() {
  const { user, signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (user) return <Navigate to="/" replace />;

  async function submit(email: string, password: string) {
    setBusy(true);
    setError("");
    try {
      if (mode === "login") await signIn(email, password);
      else await signUp(email, password);
    } catch (requestError) {
      setError(humanizeError(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="dashboard-theme grid min-h-[100dvh] lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden rounded-r-[32px] bg-[#0b0b0d] p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-20">
        <div aria-hidden="true" className="absolute -right-36 -top-32 h-[34rem] w-[34rem] rounded-full border border-white/10" />
        <div aria-hidden="true" className="absolute -right-16 top-16 h-[24rem] w-[24rem] rounded-full border border-[#1677ff]/20" />
        <div aria-hidden="true" className="absolute bottom-[-18rem] left-[-10rem] h-[30rem] w-[30rem] rounded-full bg-[#1677ff]/10 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-[#1677ff] text-white shadow-[0_12px_32px_rgba(22,119,255,.28)]"><Hexagon size={23} strokeWidth={2.5} /></span>
          <span className="text-lg font-extrabold tracking-[-0.05em]">FinSight</span>
        </div>
        <div className="relative max-w-xl animate-rise">
          <span className="mb-5 inline-flex rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-blue-200">Money, in focus</span>
          <h1 className="text-5xl font-bold leading-[1.04] tracking-[-0.06em] xl:text-7xl">A clearer view of where it goes.</h1>
          <p className="mt-6 max-w-[48ch] text-base leading-7 text-white/65">Bring your accounts, everyday spending, and monthly plans into one calm, useful view.</p>
        </div>
        <div className="relative flex items-center gap-5 text-xs text-white/55">
          <span className="font-mono text-blue-200">01 / 03</span>
          <span className="h-px w-12 bg-white/25" />
          <span>Built for better money habits</span>
        </div>
      </section>
      <section className="relative flex min-h-[100dvh] items-center justify-center px-5 py-12 md:px-12">
        <div className="w-full max-w-[420px] animate-rise">
          <div className="mb-12 lg:hidden">
            <span className="grid h-12 w-12 place-items-center rounded-full bg-[#1677ff] text-white shadow-[0_12px_32px_rgba(22,119,255,.28)]"><Hexagon size={23} strokeWidth={2.5} /></span>
            <p className="mt-4 text-lg font-extrabold tracking-[-0.05em] text-dash-ink">FinSight</p>
          </div>
          <div className="rounded-dash-card border border-dash-line bg-dash-surface p-6 shadow-dash-card sm:p-8">
            <span className="inline-flex rounded-full bg-dash-tile px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#1677ff]">{mode === "login" ? "Welcome back" : "Start with a clear view"}</span>
            <h2 className="mt-4 text-3xl font-bold tracking-[-0.05em] text-dash-ink">{mode === "login" ? "Sign in to your account" : "Create your account"}</h2>
            <p className="mt-2 mb-7 text-sm leading-6 text-dash-muted">
              {mode === "login" ? "Pick up right where you left off." : "One account for a more thoughtful money routine."}
            </p>
            <AuthForm
              mode={mode}
              onSubmit={submit}
              busy={busy}
              error={error}
              onModeChange={() => { setError(""); setMode((current) => current === "login" ? "register" : "login"); }}
            />
          </div>
          <p className="mt-6 text-center text-xs text-dash-muted"><LockKeyhole size={12} className="mr-1 inline" />Your financial data stays yours.</p>
        </div>
      </section>
    </main>
  );
}
