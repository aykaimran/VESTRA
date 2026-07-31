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
  const profileImage = user?.details?.profileImage ?? null;
  return {
    name: name || "Your account",
    email,
    initial: (name || email || "?").charAt(0).toUpperCase(),
    profileImage,
  };
}

export default function AccountMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const containerRef = useRef(null);
  const { name, email, initial, profileImage } = readUser(user);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleAvatarClick = () => {
    setOpen((v) => !v);
  };

  const handleMenuImageClick = (e) => {
    e.stopPropagation();
    if (profileImage) {
      setPreviewImage(profileImage);
    }
  };

  const closePreview = () => {
    setPreviewImage(null);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleAvatarClick}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Account menu for ${name}`}
        className="flex h-9 w-9 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-cream/40 bg-white/5 text-sm font-medium text-cream transition-colors duration-200 hover:border-cream hover:bg-cream hover:text-ink"
      >
        {profileImage ? (
          <img
            src={profileImage}
            alt={name}
            crossOrigin="anonymous"
            className="h-full w-full object-cover"
          />
        ) : (
          initial
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-56 animate-in fade-in zoom-in-95 duration-150 overflow-hidden rounded-xl border border-white/10 bg-stone shadow-xl shadow-ink/50"
        >
          <div className="border-b border-white/10 px-4 py-3 flex items-center gap-3">
            {profileImage ? (
              <img
                src={profileImage}
                alt={name}
                crossOrigin="anonymous"
                className="h-8 w-8 rounded-full object-cover flex-shrink-0 border border-white/10 cursor-zoom-in hover:opacity-80 transition-opacity"
                onClick={handleMenuImageClick}
              />
            ) : (
              <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-medium text-cream border border-white/10">
                {initial}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-cream">{name}</p>
              {email && (
                <p className="mt-0.5 truncate text-xs font-light text-mist/70">
                  {email}
                </p>
              )}
            </div>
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

      {previewImage && (
        <div
          onClick={closePreview}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm cursor-zoom-out"
        >
          <img
            src={previewImage}
            alt="Profile Preview"
            crossOrigin="anonymous"
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl transition-transform duration-200 transform scale-100 hover:scale-105"
          />
        </div>
      )}
    </div>
  );
}