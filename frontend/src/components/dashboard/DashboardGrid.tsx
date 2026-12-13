import type { ReactNode } from "react";

export function DashboardGrid({ children }: { children: ReactNode }) {
  return <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4 xl:items-stretch">{children}</section>;
}
