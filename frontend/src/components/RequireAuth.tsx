import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSession } from "../features/auth/session";

export function RequireAuth() {
  const { data, isLoading, isError } = useSession();
  const location = useLocation();
  if (isLoading) {
    return (
      <div className="grid min-h-screen place-items-center text-slate-500">
        불러오는 중…
      </div>
    );
  }
  if (isError || !data) return <Navigate to="/login" replace />;
  if (data.must_change_password && location.pathname !== "/me") {
    return <Navigate to="/me" replace />;
  }
  return <Outlet />;
}
