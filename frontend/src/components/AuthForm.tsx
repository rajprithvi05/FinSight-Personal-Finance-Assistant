import { useState, type FormEvent } from "react";

export interface AuthFormProps {
  mode: "login" | "register";
  onSubmit: (email: string, password: string) => Promise<void>;
  busy?: boolean;
  error?: string;
  onModeChange: () => void;
}

export function AuthForm({ mode, onSubmit, busy = false, error, onModeChange }: AuthFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSubmit(email.trim(), password);
  }

  const isRegister = mode === "register";

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      <label className="grid gap-2 text-xs font-semibold text-dash-muted">
        <span>Email address</span>
        <input
          autoComplete="email"
          className="min-h-12 w-full rounded-dash-tile border border-dash-line bg-dash-tile px-4 text-sm text-dash-ink outline-none transition placeholder:text-dash-label focus:border-[#1677ff]/50 focus:ring-2 focus:ring-[#1677ff]/15"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
        />
      </label>
      <label className="grid gap-2 text-xs font-semibold text-dash-muted">
        <span>Password</span>
        <input
          autoComplete={isRegister ? "new-password" : "current-password"}
          className="min-h-12 w-full rounded-dash-tile border border-dash-line bg-dash-tile px-4 text-sm text-dash-ink outline-none transition placeholder:text-dash-label focus:border-[#1677ff]/50 focus:ring-2 focus:ring-[#1677ff]/15"
          type="password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Your password"
        />
      </label>
      {error && <p role="alert" className="text-sm font-medium text-rose-600">{error}</p>}
      <button className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#1677ff] px-5 text-sm font-bold text-white shadow-[0_12px_28px_rgba(22,119,255,.24)] transition duration-200 active:scale-[0.98] disabled:opacity-50" type="submit" disabled={busy}>
        {busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
      </button>
      <p className="text-center text-sm text-dash-muted">
        {isRegister ? "Already have an account?" : "New to FinSight?"}{" "}
        <button type="button" className="font-bold text-[#1677ff] hover:underline" onClick={onModeChange}>
          {isRegister ? "Sign in" : "Create account"}
        </button>
      </p>
    </form>
  );
}
