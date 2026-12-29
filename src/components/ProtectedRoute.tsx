import { Navigate, Outlet } from "react-router-dom";
import { useStore } from "@/store/useStore";

export function ProtectedRoute() {
    const { isAuthenticated, is2faVerified, logout } = useStore();

    const hasToken = localStorage.getItem("admin_token");
    const expiryStr = localStorage.getItem("admin_session_expiry");
    const isExpired = expiryStr ? Date.now() > parseInt(expiryStr) : false;

    if (isExpired || !hasToken) {
        if (isAuthenticated || hasToken) {
            logout();
        }
        return <Navigate to="/login" replace />;
    }

    if (!isAuthenticated || !is2faVerified) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}
