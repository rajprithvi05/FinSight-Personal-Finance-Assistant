import { useEffect, useState, type FormEvent } from "react";
import { Bell, ChevronDown, Hexagon, Search, X } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

const tabs = [
  { label: "Overview", path: "/", section: "overview" },
  { label: "Spending", path: "/transactions", section: "transactions" },
  { label: "Accounts", path: "/transactions", section: "accounts" },
  { label: "Budgets", path: "/transactions", section: "budgets" },
  { label: "Insights", path: "/assistant", section: "assistant" },
];

export function TopNav({
  email,
  onSignOut,
}: {
  email: string;
  onSignOut: () => void;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(
    location.pathname === "/assistant" ? "Insights" :
      location.pathname === "/transactions" ? "Spending" : "Overview",
  );
  useEffect(() => {
    setActiveTab(
      location.pathname === "/assistant" ? "Insights" :
        location.pathname === "/transactions" ? "Spending" : "Overview",
    );
  }, [location.pathname]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const displayName = email.split("@")[0] || "FinSight user";
  const initials = displayName.slice(0, 2).toUpperCase();

  function jumpTo(section: string, label?: string) {
    setActiveTab(label ?? activeTab);
    if (location.pathname === "/" && section !== "overview") {
      document.getElementById(section)?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (section === "overview") navigate("/");
    else if (section === "assistant") navigate("/assistant");
    else navigate("/transactions");
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = searchTerm.toLowerCase();
    const section = query.includes("account")
      ? "accounts"
      : query.includes("budget") || query.includes("goal")
        ? "savings-goals"
        : query.includes("trend") || query.includes("month")
          ? "spending-trends"
          : query.includes("net") || query.includes("cash")
            ? "net-worth"
            : "monthly-spending";
    if (location.pathname === "/") jumpTo(section);
    else if (query.includes("assistant") || query.includes("ask")) navigate("/assistant");
    else navigate("/transactions");
    setSearchOpen(false);
  }

  return (
    <header className="relative z-30 mx-auto mt-4 flex min-h-[68px] max-w-[1480px] items-center justify-between gap-3 rounded-full border border-dash-line bg-dash-surface/90 px-4 shadow-dash-card backdrop-blur-xl sm:px-6">
      <button type="button" onClick={() => navigate("/")} className="flex shrink-0 items-center gap-2.5" aria-label="FinSight overview">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[#1677ff]/10 text-[#1677ff]">
          <Hexagon aria-hidden="true" size={22} strokeWidth={2.8} />
        </span>
        <span className="hidden text-lg font-extrabold tracking-[-0.06em] text-dash-ink sm:inline">FinSight</span>
      </button>

      <nav aria-label="Dashboard sections" className="hidden items-center gap-1 rounded-full bg-dash-tile/70 p-1 lg:flex">
        {tabs.map((tab) => (
          <button
            type="button"
            key={tab.label}
            onClick={() => {
              setActiveTab(tab.label);
              if (location.pathname === "/" && tab.section !== "transactions" && tab.section !== "assistant") {
                jumpTo(tab.section, tab.label);
              } else {
                navigate(tab.path);
              }
            }}
            aria-current={activeTab === tab.label ? "page" : undefined}
            className={`min-h-10 rounded-full px-4 text-xs font-semibold transition duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              activeTab === tab.label
                ? "bg-dash-surface text-[#1677ff] shadow-[0_3px_12px_rgba(15,23,42,.06)]"
                : "text-dash-muted hover:text-dash-ink"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="flex shrink-0 items-center gap-2">
        {searchOpen && (
          <form onSubmit={submitSearch} className="absolute left-3 right-3 top-[76px] flex items-center gap-2 rounded-2xl border border-dash-line bg-dash-surface p-2 shadow-dash-card sm:left-auto sm:right-28 sm:w-72">
            <Search size={16} className="ml-2 text-dash-muted" />
            <input autoFocus aria-label="Search dashboard sections" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Find spending, budgets…" className="min-w-0 flex-1 bg-transparent px-1 py-2 text-sm text-dash-ink outline-none placeholder:text-dash-label" />
            <button type="button" aria-label="Close search" onClick={() => setSearchOpen(false)} className="grid h-9 w-9 place-items-center rounded-full text-dash-muted hover:bg-dash-tile"><X size={15} /></button>
          </form>
        )}
        {noticeOpen && (
          <div className="absolute right-16 top-[76px] w-64 rounded-2xl border border-dash-line bg-dash-surface p-4 text-sm text-dash-muted shadow-dash-card">
            <p className="font-semibold text-dash-ink">No new alerts</p>
            <p className="mt-1 text-xs leading-5">Budget and account updates will appear here.</p>
          </div>
        )}
        <button type="button" aria-label={searchOpen ? "Close dashboard search" : "Search dashboard"} onClick={() => { setSearchOpen((open) => !open); setNoticeOpen(false); }} className="grid h-10 w-10 place-items-center rounded-full border border-dash-line bg-dash-surface text-dash-muted transition hover:bg-dash-tile hover:text-dash-ink">
          {searchOpen ? <X size={17} /> : <Search size={17} />}
        </button>
        <button type="button" aria-label="Notifications" aria-expanded={noticeOpen} onClick={() => { setNoticeOpen((open) => !open); setSearchOpen(false); }} className="relative grid h-10 w-10 place-items-center rounded-full border border-dash-line bg-dash-surface text-dash-muted transition hover:bg-dash-tile hover:text-dash-ink">
          <Bell size={17} />
        </button>
        <div className="relative hidden sm:block">
          <button type="button" aria-label="Open account menu" aria-expanded={profileOpen} onClick={() => setProfileOpen((open) => !open)} className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 text-left transition hover:bg-dash-tile">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#1677ff] text-[11px] font-bold text-white">{initials}</span>
            <span className="hidden min-w-0 md:block">
              <span className="block max-w-32 truncate text-xs font-bold leading-4 text-dash-ink">{displayName}</span>
              <span className="block text-[10px] leading-4 text-dash-muted">Personal account</span>
            </span>
            <ChevronDown size={14} className="text-dash-muted" />
          </button>
          {profileOpen && (
            <div className="absolute right-0 top-12 w-56 rounded-2xl border border-dash-line bg-dash-surface p-3 shadow-dash-card">
              <p className="truncate px-2 py-2 text-xs text-dash-muted">{email}</p>
              <button type="button" onClick={onSignOut} className="w-full rounded-xl px-2 py-2 text-left text-sm font-semibold text-dash-ink transition hover:bg-dash-tile">Sign out</button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
