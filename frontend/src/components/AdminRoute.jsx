/**
 * Route guard for the admin pages: a signed-out visitor goes to /login, a
 * signed-in customer goes home. Used as a layout route, so the admin pages
 * render through <Outlet /> and never mount the shop navbar.
 */
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AdminRoute() {
  const { user, isAdmin, loading } = useAuth();
  if (loading) {
    return (
      <main className="min-h-screen bg-gradient-to-b from-stone/30 to-ink/90 flex items-center justify-center">
        <p className="text-sm font-light tracking-wide text-mist/70">
          Checking your access…
        </p>
      </main>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  return <Outlet />;
}
