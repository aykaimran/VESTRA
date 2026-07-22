/**
 * Wraps every customer-facing route: the shop navbar plus the page itself.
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
