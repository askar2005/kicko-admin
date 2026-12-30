import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppLayout } from "@/layouts/AppLayout";
import { Login } from "@/pages/Login";

const Dashboard = lazy(() => import("@/pages/Dashboard").then((m) => ({ default: m.Dashboard })));
const Users = lazy(() => import("@/pages/Users").then((m) => ({ default: m.Users })));
const Turfs = lazy(() => import("@/pages/Turfs").then((m) => ({ default: m.Turfs })));
const Finance = lazy(() => import("@/pages/Finance").then((m) => ({ default: m.Finance })));
const Audit = lazy(() => import("@/pages/Audit").then((m) => ({ default: m.Audit })));
const Security = lazy(() => import("@/pages/Security").then((m) => ({ default: m.Security })));
const Settings = lazy(() => import("@/pages/Settings").then((m) => ({ default: m.Settings })));
const TurfView = lazy(() => import("@/pages/TurfView").then((m) => ({ default: m.TurfView })));

const RouteFallback = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="w-8 h-8 rounded-full border-4 border-zinc-200 border-t-zinc-800 animate-spin" />
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<Navigate to="/app/dashboard" replace />} />
          <Route path="/login" element={<Login />} />

          {/* Protected Admin Routes */}
          <Route path="/app" element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="users" element={<Users />} />
              <Route path="turfs" element={<Turfs />} />
              <Route path="finance" element={<Finance />} />
              <Route path="turfs/:turfId" element={<TurfView />} />
              <Route path="audit" element={<Audit />} />
              <Route path="security" element={<Security />} />
              <Route path="settings" element={<Settings />} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
