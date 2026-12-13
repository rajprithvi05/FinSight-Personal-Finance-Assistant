import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "../../context/AuthContext";
import { Sidebar } from "./Sidebar";
import { TopNav } from "./TopNav";

const THEME_KEY = "finsight.dashboardTheme";

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const [dark, setDark] = useState(() => localStorage.getItem(THEME_KEY) === "dark");

  useEffect(() => {
    localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
  }, [dark]);

  return (
    <div className={`dashboard-theme min-h-[100dvh] ${dark ? "dark" : ""}`}>
      <Sidebar dark={dark} onToggleTheme={() => setDark((value) => !value)} onSignOut={signOut} />
      <div className="min-w-0 pb-24 xl:pb-8 xl:pl-[104px]">
        <TopNav email={user?.email ?? ""} onSignOut={signOut} />
        <main className="mx-auto max-w-[1480px] px-3 pb-8 pt-5 sm:px-5 xl:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
