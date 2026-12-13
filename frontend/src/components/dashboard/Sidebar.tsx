import {
  Compass,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Settings2,
  TrendingUp,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { ReactNode } from "react";

const iconClass = "h-[19px] w-[19px]";

function NavigationButton({
  label,
  active = false,
  children,
  onClick,
}: {
  label: string;
  active?: boolean;
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`grid h-11 w-11 place-items-center rounded-full transition duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] focus-visible:ring-2 focus-visible:ring-blue-400 ${
        active
          ? "bg-[#1677ff] text-white shadow-[0_8px_24px_rgba(22,119,255,.35)]"
          : "bg-white/[0.06] text-white/65 hover:bg-white/[0.12] hover:text-white"
      }`}
    >
      {children}
    </button>
  );
}

function NavigationLink({
  to,
  label,
  children,
}: {
  to: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <Link
      to={to}
      aria-label={label}
      title={label}
      className="grid h-11 w-11 place-items-center rounded-full bg-white/[0.06] text-white/65 transition duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:bg-white/[0.12] hover:text-white focus-visible:ring-2 focus-visible:ring-blue-400"
    >
      {children}
    </Link>
  );
}

export function Sidebar({
  dark,
  onToggleTheme,
  onSignOut,
}: {
  dark: boolean;
  onToggleTheme: () => void;
  onSignOut: () => void;
}) {
  function scrollToTrends() {
    document.getElementById("spending-trends")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      <aside aria-label="Dashboard sidebar" className="fixed bottom-4 left-4 top-4 z-40 hidden w-[72px] flex-col items-center rounded-[28px] bg-[#0b0b0d] py-4 shadow-[0_18px_42px_rgba(5,8,22,.20)] xl:flex">
        <Link to="/" aria-label="FinSight overview" className="mb-8 grid h-11 w-11 place-items-center rounded-full bg-[#1677ff] text-white shadow-[0_8px_24px_rgba(22,119,255,.35)]">
          <LayoutDashboard aria-hidden="true" size={20} />
        </Link>
        <nav className="flex flex-col items-center gap-3" aria-label="Quick navigation">
          <NavigationLink to="/transactions" label="Transactions"><Compass className={iconClass} /></NavigationLink>
          <NavigationLink to="/assistant" label="AI assistant"><MessageCircle className={iconClass} /></NavigationLink>
          <NavigationButton label="Spending trends" onClick={scrollToTrends}><TrendingUp className={iconClass} /></NavigationButton>
          <NavigationButton label={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={onToggleTheme}>
            <Settings2 className={iconClass} />
          </NavigationButton>
        </nav>
        <div className="mt-auto">
          <NavigationButton label="Sign out" onClick={onSignOut}><LogOut className={iconClass} /></NavigationButton>
        </div>
      </aside>

      <nav aria-label="Mobile dashboard navigation" className="fixed bottom-3 left-3 right-3 z-40 flex h-[68px] items-center justify-around rounded-[22px] border border-white/10 bg-[#0b0b0d] px-2 shadow-[0_16px_40px_rgba(5,8,22,.28)] xl:hidden">
        <Link to="/" aria-label="Overview" className="grid h-11 w-11 place-items-center rounded-full bg-[#1677ff] text-white"><LayoutDashboard className={iconClass} /></Link>
        <Link to="/transactions" aria-label="Transactions" className="grid h-11 w-11 place-items-center rounded-full text-white/65 hover:bg-white/10 hover:text-white"><Compass className={iconClass} /></Link>
        <Link to="/assistant" aria-label="AI assistant" className="grid h-11 w-11 place-items-center rounded-full text-white/65 hover:bg-white/10 hover:text-white"><MessageCircle className={iconClass} /></Link>
        <button type="button" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} onClick={onToggleTheme} className="grid h-11 w-11 place-items-center rounded-full text-white/65 hover:bg-white/10 hover:text-white"><Settings2 className={iconClass} /></button>
        <button type="button" aria-label="Sign out" onClick={onSignOut} className="grid h-11 w-11 place-items-center rounded-full text-white/65 hover:bg-white/10 hover:text-white"><LogOut className={iconClass} /></button>
      </nav>
    </>
  );
}
