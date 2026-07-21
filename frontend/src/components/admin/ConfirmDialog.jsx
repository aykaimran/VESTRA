/**
 * Confirmation before something irreversible. Focus starts on the dismiss
 * button and Escape closes it, so the safe choice is the one a keystroke lands
 * on , the same treatment the logout dialog in Navbar.jsx gets.
 */
import { useEffect, useRef } from "react";

export default function ConfirmDialog({
  title,
  body,
  confirmLabel,
  busy,
  error,
  onConfirm,
  onDismiss,
}) {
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
        aria-labelledby="confirm-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-white/10 bg-gradient-to-b from-stone/95 to-ink/95 p-8 shadow-2xl shadow-ink/50"
      >
        <h2 id="confirm-title" className="text-xl font-light text-cream">
          {title}
        </h2>
        <p className="mt-2 text-sm font-light leading-relaxed text-mist/70">
          {body}
        </p>

        {error && (
          <p
            role="alert"
            className="mt-5 rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-2.5 text-sm font-light text-red-400"
          >
            {error}
          </p>
        )}

        <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row">
          <button
            ref={dismissRef}
            type="button"
            onClick={onDismiss}
            className="flex-1 rounded-xl border border-white/15 px-6 py-2.5 text-sm font-medium text-mist transition-all hover:border-cream/40 hover:bg-white/5 hover:text-cream"
          >
            Keep it
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="flex-1 rounded-xl bg-red-500 px-6 py-2.5 text-sm font-medium tracking-wide text-white transition-all hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
