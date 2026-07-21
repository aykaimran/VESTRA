/**
 * Wraps every customer-facing route: the shop navbar plus the page itself.
 *
 * The two sides of the app are kept apart here. An admin account is a
 * back-office account and nothing else — it cannot browse, cart, or order, so
 * it is bounced to /admin. Reaching the shop means signing out and signing in
 * with a customer account. AdminRoute enforces the mirror of this rule.
 */
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";

export default function CustomerLayout() {
  const { isAdmin } = useAuth();

  if (isAdmin) return <Navigate to="/admin" replace />; //separating admin and customer routes here
  return (
    <>
      <Navbar />
      <Outlet />
    </>
  );
}
