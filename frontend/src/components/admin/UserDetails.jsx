/**
 * The drawer an account is viewed in. Everything here is read-only except the
 * block switch — an admin can shut an account out, but never rewrite someone
 * else's name, email or address from this screen.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatPrice } from "../../utils/format";
import Toggle from "./shared/Toggle";

const LABEL =
  "mb-1.5 block text-[0.65rem] uppercase tracking-[0.15em] text-mist/70";
const READONLY =
  "w-full rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2.5 text-sm font-light text-cream";

function Field({ label, value, span }) {
  return (
    <div className={span ? "sm:col-span-2" : undefined}>
      <span className={LABEL}>{label}</span>
      <p className={`${READONLY} ${value ? "" : "text-mist/40"}`}>
        {value || "Not given"}
      </p>
    </div>
  );
}

export default function UserDetails({
  user,
  onToggleBlock,
  onDismiss,
  hasReviews,
}) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(onDismiss, 280);
  };

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const viewOrders = () =>
    navigate(`/admin/orders?customer=${encodeURIComponent(user.name)}`);

  const handleToggle = async (next) => {
    setBusy(true);
    await onToggleBlock(next);
    setBusy(false);
  };

  const address = [user.address, user.city, user.state, user.postalCode]
    .filter(Boolean)
    .join(", ");

  return (
    <div
      onClick={handleClose}
      className={`fixed inset-0 z-[60] flex justify-end ${
        isClosing ? "backdrop-out" : "backdrop-in"
      }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-details-title"
        onClick={(e) => e.stopPropagation()}
        className={`${
          isClosing ? "drawer-out" : "drawer-in"
        } flex h-full w-full max-w-lg flex-col overflow-hidden border-l border-white/10 bg-gradient-to-b from-stone to-ink shadow-2xl shadow-ink/50`}
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-8 py-6">
          <div className="min-w-0">
            <h2
              id="user-details-title"
              className="truncate text-xl font-light text-cream"
            >
              {user.name}
            </h2>
            <p className="mt-1 truncate text-sm font-light text-mist/60">
              {user.role === "admin" ? "Admin" : "Customer"} · {user.email}
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 text-mist transition-colors hover:border-white/25 hover:bg-white/5 hover:text-cream"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              className="h-4 w-4"
            >
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-8 py-6">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
              <p className="text-xl font-light tabular-nums text-cream">
                {user.orderCount}
              </p>
              <p className="mt-0.5 text-[0.6rem] uppercase tracking-[0.15em] text-mist/60">
                {user.orderCount === 1 ? "Order" : "Orders"}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
              <p
                className="truncate text-xl font-light tabular-nums text-cream"
                title={formatPrice(user.totalSpend)}
              >
                {formatPrice(user.totalSpend)}
              </p>
              <p className="mt-0.5 text-[0.6rem] uppercase tracking-[0.15em] text-mist/60">
                Total spend
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={viewOrders}
            disabled={user.orderCount === 0}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-6 py-2.5 text-sm font-medium text-cream transition-all hover:border-cream/40 hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              className="h-4 w-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12A1.125 1.125 0 0119.75 21.75H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z"
              />
            </svg>
            {user.orderCount === 0
              ? "No orders to view"
              : `View ${user.orderCount === 1 ? "order" : "orders"}`}
          </button>

          {hasReviews ? (
            <button
              type="button"
              onClick={() =>
                navigate(
                  `/admin/reviews?search=${encodeURIComponent(user.email)}`,
                )
              }
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-6 py-2.5 text-sm font-medium text-cream transition-all hover:border-cream/40 hover:bg-white/5"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                className="h-4 w-4 text-sand"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.562.562 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
                />
              </svg>
              Read Review
            </button>
          ) : (
            <div className="mt-3 flex w-full items-center justify-center rounded-xl border border-white/10 bg-white/[0.01] px-6 py-2.5 text-sm font-light text-mist/40">
              No reviews exist
            </div>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Name" value={user.name} span />
            <Field label="Email" value={user.email} span />
            <Field label="Phone" value={user.phone} />
            <Field
              label="Role"
              value={user.role === "admin" ? "Admin" : "Customer"}
            />
            <Field label="Address" value={address} span />
          </div>

          <p className="mt-3 text-xs font-light text-mist/40">
            Account details are shown as the customer entered them and cannot be
            changed here.
          </p>
          {user.role !== "admin" && (
            <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-6">
              <div className="min-w-0">
                <p className="text-sm font-light text-cream">Blocked</p>
                <p className="mt-0.5 text-xs font-light text-mist/50">
                  A blocked account cannot sign in.
                </p>
              </div>
              <Toggle
                checked={user.isBlocked}
                disabled={busy}
                onChange={handleToggle}
                label={`${user.isBlocked ? "Unblock" : "Block"} ${user.name}`}
              />
            </div>
          )}
        </div>

        <footer className="flex shrink-0 justify-end border-t border-white/10 bg-ink/40 px-8 py-5">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-xl border border-white/15 px-6 py-2.5 text-sm font-medium text-mist transition-all hover:border-cream/40 hover:bg-white/5 hover:text-cream"
          >
            Close
          </button>
        </footer>
      </div>
    </div>
  );
}
