/**
 * Wraps every customer-facing route: the shop navbar plus the page itself.
 */
import { useState, useEffect } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import DiscountBanner from "../components/DiscountBanner";

export default function CustomerLayout() {
  const { isAdmin } = useAuth();
  const [bannerHeight, setBannerHeight] = useState(0);

  if (isAdmin) return <Navigate to="/admin" replace />;

  return (
    <>
      <DiscountBanner onHeightChange={setBannerHeight} />
      <Navbar bannerHeight={bannerHeight} />
      <main
        className="min-h-screen"
        style={{
          paddingTop: `${bannerHeight}px`,
          transition: "padding-top 0.3s ease",
        }}
      >
        <Outlet />
      </main>
    </>
  );
}
