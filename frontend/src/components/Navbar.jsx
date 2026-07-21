/**
 * The site navbar: fixed to the top, transparent over the hero until scrolled.
 * Shows Login/Sign Up or Logout depending on AuthContext, with a confirmation
 * dialog before signing out.
 */

import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { toast } from "react-toastify";
import { BRAND_NAME } from "../config";
import CartIcon from "./CartIcon";

function CartLink({ count, onNavigate, className = "" }) {
  return (
    <Link
      to="/cart"
      onClick={onNavigate}
      aria-label={
        count > 0
          ? `Cart, ${count} item${count === 1 ? "" : "s"}`
          : "Cart, empty"
      }
      className={`relative flex h-10 w-10 items-center justify-center text-sand/90 transition-colors duration-200 hover:text-cream ${className}`}
    >
      <CartIcon className="h-9 w-9" />
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-cream px-1 text-[0.6rem] font-medium tabular-nums text-ink">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}

function LogoutConfirm({ onConfirm, onDismiss }) {
  const dismissRef = useRef(null);
  useEffect(() => {
    dismissRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDismiss]);

  return (
    <div
      onClick={onDismiss}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/80 px-4 backdrop-blur-md"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-confirm-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md animate-in fade-in zoom-in-95 duration-200 rounded-2xl border border-white/10 bg-gradient-to-b from-stone/95 to-ink/95 p-8 shadow-2xl shadow-ink/50"
      >
        {/* Icon */}
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10 mb-6">
          <svg
            className="h-8 w-8 text-red-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
            />
          </svg>
        </div>

        <h2
          id="logout-confirm-title"
          className="text-center text-xl font-light text-cream"
        >
          Log out?
        </h2>
        <p className="mt-2 text-center text-sm font-light text-mist/70 leading-relaxed">
          You&rsquo;ll need to sign in again to reach your orders. Your cart
          stays where it is.
        </p>

        <div className="mt-8 flex flex-col-reverse sm:flex-row gap-3">
          <button
            ref={dismissRef}
            type="button"
            onClick={onDismiss}
            className="flex-1 rounded-xl border border-white/15 bg-transparent px-6 py-3 text-sm font-medium text-mist transition-all hover:border-cream/40 hover:text-cream hover:bg-white/5 active:scale-[0.98]"
          >
            Stay signed in
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 rounded-xl bg-red-500 px-6 py-3 text-sm font-medium tracking-wide text-white transition-all hover:bg-red-600 hover:shadow-lg hover:shadow-red-500/20 active:scale-[0.98]"
          >
            Yes, log me out
          </button>
        </div>
      </div>
    </div>
  );
}
export default function Navbar() {
  const navigate = useNavigate();
  const { user, isAdmin, logout } = useAuth();
  const { count } = useCart();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmingLogout, setConfirmingLogout] = useState(false);

  const handleLogout = () => {
    setConfirmingLogout(false);
    logout();
    setMenuOpen(false);

    toast.info("You are logged out. Your cart is still here.");
    navigate("/");
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24); //check if you scrolled 24 px
    onScroll(); //checks initial positions
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
          scrolled
            ? "border-b border-white/10 bg-ink/80 backdrop-blur-md"
            : "border-b border-transparent bg-transparent"
        }`}
      >
        <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 md:h-20 lg:px-10">
          <Link
            to="/"
            className="font-display text-xl font-semibold tracking-[0.25em] text-cream md:text-2xl"
            aria-label={`${BRAND_NAME} home`}
          >
            {BRAND_NAME}
          </Link>

          <div className="hidden items-center gap-3 md:flex">
            {user && (
              <NavLink
                to="/orders"
                className="px-3 py-2 text-sm font-light tracking-wide text-sand/90 transition-colors duration-200 hover:text-cream cursor-pointer"
              >
                Orders
              </NavLink>
            )}
            {isAdmin && (
              <NavLink
                to="/admin/products"
                className="px-3 py-2 text-sm font-light tracking-wide text-sand/90 transition-colors duration-200 hover:text-cream cursor-pointer"
              >
                Admin
              </NavLink>
            )}
            <CartLink count={count} />
            {user ? (
              <button
                type="button"
                onClick={() => setConfirmingLogout(true)}
                className="rounded-full border border-cream/80 px-5 py-2 text-sm font-medium tracking-wide text-cream transition-colors duration-200 hover:bg-cream hover:text-ink cursor-pointer"
              >
                Logout
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-3 py-2 text-sm font-light tracking-wide text-sand/90 transition-colors duration-200 hover:text-cream cursor-pointer"
                >
                  Login
                </Link>
                <Link
                  to="/signup"
                  className="rounded-full border border-cream/80 px-5 py-2 text-sm font-medium tracking-wide text-cream transition-colors duration-200 hover:bg-cream hover:text-ink cursor-pointer"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-1 md:hidden">
            <CartLink count={count} onNavigate={() => setMenuOpen(false)} />
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center text-cream"
              aria-label="Toggle menu"
              aria-expanded={menuOpen}
            >
              <span className="relative block h-4 w-6">
                <span
                  className={`absolute left-0 block h-px w-6 bg-current transition-transform duration-300 ${
                    menuOpen ? "top-1/2 rotate-45" : "top-0"
                  }`}
                />
                <span
                  className={`absolute left-0 top-1/2 block h-px w-6 bg-current transition-opacity duration-200 ${
                    menuOpen ? "opacity-0" : "opacity-100"
                  }`}
                />
                <span
                  className={`absolute left-0 block h-px w-6 bg-current transition-transform duration-300 ${
                    menuOpen ? "top-1/2 -rotate-45" : "top-full"
                  }`}
                />
              </span>
            </button>
          </div>
        </nav>

        {/* Mobile dropdown */}
        <div
          className={`overflow-hidden border-t border-white/10 bg-ink/95 backdrop-blur-md transition-[max-height] duration-300 ease-in-out md:hidden ${
            menuOpen ? "max-h-96" : "max-h-0"
          }`}
        >
          <ul className="flex flex-col gap-1 px-6 py-4">
            {user && (
              <li>
                <NavLink
                  to="/orders"
                  onClick={() => setMenuOpen(false)}
                  className="block py-2 text-sm font-light tracking-wide text-sand/90 transition-colors hover:text-cream"
                >
                  Orders
                </NavLink>
              </li>
            )}
            {isAdmin && (
              <li>
                <NavLink
                  to="/admin/products"
                  onClick={() => setMenuOpen(false)}
                  className="block py-2 text-sm font-light tracking-wide text-sand/90 transition-colors hover:text-cream"
                >
                  Admin
                </NavLink>
              </li>
            )}
            <li className="mt-3 flex gap-3 border-t border-white/10 pt-4">
              {user ? (
                <button
                  type="button"
                  onClick={() => setConfirmingLogout(true)}
                  className="flex-1 rounded-full bg-cream py-2 text-center text-sm font-medium text-ink transition-colors hover:bg-sand cursor-pointer"
                >
                  Logout
                </button>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-full border border-cream/40 py-2 text-center text-sm text-cream transition-colors hover:border-cream cursor-pointer"
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMenuOpen(false)}
                    className="flex-1 rounded-full bg-cream py-2 text-center text-sm font-medium text-ink transition-colors hover:bg-sand cursor-pointer"
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </li>
          </ul>
        </div>
      </header>

      {confirmingLogout && user && (
        <LogoutConfirm
          onConfirm={handleLogout}
          onDismiss={() => setConfirmingLogout(false)}
        />
      )}
    </>
  );
}
