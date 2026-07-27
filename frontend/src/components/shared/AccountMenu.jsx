/**
 * The avatar button in the navbar: the user's initial in a circle, opening a
 * dropdown with their name and a logout option. Shared by the shop navbar and
 * the admin navbar, which differ only in what onLogout does.
 */
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

function readUser(user) {
  const name = (user?.Name ?? user?.name ?? "").trim();
  const email = (user?.Email ?? user?.email ?? "").trim();
  return {
    name: name || "Your account",
    email,
    initial: (name || email || "?").charAt(0).toUpperCase(),
  };
}

export default function AccountMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const { name, email, initial } = readUser(user);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event) => {
      //close it when clicked outside
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      //close it when escape is pressed
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${name}`}
        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-cream/40 bg-white/5 text-sm font-medium text-cream transition-colors duration-200 hover:border-cream hover:bg-cream hover:text-ink"
      >
        {initial}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-56 animate-in fade-in zoom-in-95 duration-150 overflow-hidden rounded-xl border border-white/10 bg-stone shadow-xl shadow-ink/50"
        >
          <div className="border-b border-white/10 px-4 py-3">
            <p className="truncate text-sm font-medium text-cream">{name}</p>
            {email && (
              <p className="mt-0.5 truncate text-xs font-light text-mist/70">
                {email}
              </p>
            )}
          </div>
          <Link
            to={user?.role === "admin" ? "/admin/settings" : "/settings"}
            role="menuitem"
            onClick={() => setOpen(false)}
            className="block w-full cursor-pointer px-4 py-3 text-left text-sm font-light text-mist transition-colors hover:bg-white/5 hover:text-cream border-b border-white/10"
          >
            Settings
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
            className="block w-full cursor-pointer px-4 py-3 text-left text-sm font-light text-mist transition-colors hover:bg-red-500/10 hover:text-red-300"
          >
            Logout
          </button>
        </div>
      )}
    </div>
  );
}
