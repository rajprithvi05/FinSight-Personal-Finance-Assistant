import { Outlet } from "react-router-dom";
import { DashboardLayout } from "./dashboard/DashboardLayout";

export function AppShell() {
  return (
    <DashboardLayout>
      <main className="mx-auto max-w-[1480px]">
        <Outlet />
      </main>
    </DashboardLayout>
  );
}
