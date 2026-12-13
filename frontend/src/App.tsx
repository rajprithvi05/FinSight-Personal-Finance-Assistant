import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { AuthPage } from "./pages/AuthPage";

const DashboardPage = lazy(() => import("./pages/DashboardPage").then((module) => ({ default: module.DashboardPage })));
const TransactionsPage = lazy(() => import("./pages/TransactionsPage").then((module) => ({ default: module.TransactionsPage })));
const AssistantPage = lazy(() => import("./pages/AssistantPage").then((module) => ({ default: module.AssistantPage })));

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route element={<ProtectedRoute />}>
            <Route index element={<Suspense fallback={<PageSkeleton />}><DashboardPage /></Suspense>} />
            <Route element={<AppShell />}>
              <Route path="transactions" element={<Suspense fallback={<PageSkeleton />}><TransactionsPage /></Suspense>} />
              <Route path="assistant" element={<Suspense fallback={<PageSkeleton />}><AssistantPage /></Suspense>} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

function PageSkeleton() {
  return (
    <div aria-label="Loading page" className="space-y-6">
      <div className="skeleton h-12 w-2/5 rounded-xl" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="skeleton h-36 rounded-3xl" />
        <div className="skeleton h-36 rounded-3xl" />
        <div className="skeleton h-36 rounded-3xl" />
      </div>
      <div className="skeleton h-72 rounded-3xl" />
    </div>
  );
}
