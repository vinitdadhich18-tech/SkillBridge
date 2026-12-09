import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./useAuth.js";

export default function RoleRoute({ role, allowedRoles, children }) {
  const { user, isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div className="container" role="status" aria-live="polite">
        Loading session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const permitted = allowedRoles || (role ? [role] : []);
  if (permitted.length > 0 && !permitted.includes(user?.role)) {
    const fallbackPath = user?.role === "recruiter" ? "/recruiter" : "/student";
    return <Navigate to={fallbackPath} replace />;
  }

  return children ?? <Outlet />;
}
