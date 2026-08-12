/**
 * Wraps every customer-facing route: the shop navbar plus the page itself.
 */
// CustomerLayout.jsx
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";
import { useState, useEffect } from "react";

export default function CustomerLayout() {
  const { isAdmin } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [bannerHeight, setBannerHeight] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (isAdmin) return <Navigate to="/admin" replace />;

  return (
    <>
      <Navbar onBannerHeightChange={setBannerHeight} />
      <main
        className="min-h-screen transition-all duration-300"
        style={{
          paddingTop: scrolled ? "64px" : `${64 + bannerHeight}px`,
        }}
      >
        <Outlet />
      </main>
    </>
  );
}
