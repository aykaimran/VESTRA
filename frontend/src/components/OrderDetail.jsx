/**
 * A single order, at /orders/:id — items, address, and cancelling.
 * Fetched by id so the page survives a refresh or a pasted link.
 */

import { useEffect, useState, useRef } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { fetchOrder, cancelOrder } from "../api/orders";
import { formatPrice, formatDate } from "../utils/format";
import StatusBadge from "./OrderStatus";

function PageSkeleton() {
  return (
    <div className="mt-8 space-y-4">
      <div className="h-8 w-1/3 rounded bg-stone/80 animate-pulse" />
      <div className="h-64 rounded-2xl border border-white/10 bg-stone/60 animate-pulse" />
    </div>
  );
}

function OrderLine({ item }) {
  return (
    <li className="flex gap-5 border-b border-white/10 py-6">
      <Link
        to={`/products/${item.productId}`}
        className="h-32 w-24 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-stone/60 shadow-lg shadow-ink/20"
      >
        {item.image ? (
          <img
            src={item.image}
            alt={item.name}
            className="h-full w-full object-cover transition-transform hover:scale-105 cursor-pointer"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-[0.55rem] uppercase tracking-[0.15em] text-mist">
            No image
          </div>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          to={`/products/${item.productId}`}
          className="text-base font-light leading-snug text-cream transition-colors hover:text-sand cursor-pointer"
        >
          {item.name}
        </Link>
        <p className="mt-1.5 text-xs font-light text-mist/70">
          {[item.colour, item.size].filter(Boolean).join(" · ")}
        </p>
        <p className="mt-1.5 text-sm font-light text-sand">
          {formatPrice(item.price)}
          <span className="text-mist/60"> × {item.quantity}</span>
        </p>
      </div>

      <p className="shrink-0 text-base font-light tabular-nums text-cream">
        {formatPrice(item.price * item.quantity)}
      </p>
    </li>
  );
}

function CancelModal({ order, busy, onConfirm, onDismiss }) {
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
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/80 px-4 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-order-title"
        className="relative w-full max-w-md animate-in fade-in zoom-in-95 duration-200 rounded-2xl border border-white/10 bg-gradient-to-b from-stone/95 to-ink/95 p-8 shadow-2xl shadow-ink/50"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-full p-1.5 text-mist/60 transition-all hover:bg-white/10 hover:text-cream hover:scale-110 cursor-pointer"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>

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
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </div>

        <h2
          id="cancel-order-title"
          className="text-center text-xl font-light text-cream"
        >
          Cancel this order?
        </h2>
        <p className="mt-2 text-center text-sm font-light text-mist/70 leading-relaxed">
          Order <span className="text-cream/80">#{order.orderNo}</span>{" "}
          won&rsquo;t be sent. This action cannot be undone.
        </p>

        <div className="mt-8 flex flex-col-reverse sm:flex-row gap-3">
          <button
            ref={dismissRef}
            type="button"
            onClick={onDismiss}
            disabled={busy}
            className="flex-1 rounded-xl border border-white/15 bg-transparent px-6 py-3 text-sm font-medium text-mist transition-all hover:border-cream/40 hover:text-cream hover:bg-white/5 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            Keep order
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="flex-1 rounded-xl bg-red-500 px-6 py-3 text-sm font-medium tracking-wide text-white transition-all hover:bg-red-600 hover:shadow-lg hover:shadow-red-500/20 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            {busy ? "Cancelling…" : "Yes, cancel it"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function OrderDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState({ loading: true, error: "" });
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState({ busy: false, error: "" });

  useEffect(() => {
    let ignore = false;
    setStatus({ loading: true, error: "" });

    fetchOrder(id)
      .then((data) => {
        if (ignore) return;
        setOrder(data);
        setStatus({ loading: false, error: "" });
      })
      .catch((err) => {
        if (ignore) return;
        setStatus({ loading: false, error: err.message });
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  const handleCancel = async () => {
    setCancelling({ busy: true, error: "" });
    try {
      const cancelled = await cancelOrder(id);
      setOrder((prev) => ({
        ...prev,
        status: cancelled.status,
        canCancel: false,
      }));
      setShowCancelModal(false);
      setCancelling({ busy: false, error: "" });
    } catch (err) {
      setCancelling({ busy: false, error: err.message });
    }
  };

  if (!user) return <Navigate to="/login" replace />;

  return (
    <main className="min-h-screen bg-gradient-to-b from-stone/30 to-ink/90">
      <div className="mx-auto max-w-full px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24 lg:pt-28 pb-12">
        <Link
          to="/orders"
          className="inline-block text-[0.65rem] uppercase tracking-[0.2em] text-mist transition-colors hover:text-cream mb-6"
        >
          &larr; Back to your orders
        </Link>

        {status.loading && <PageSkeleton />}

        {status.error && (
          <p
            role="alert"
            className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
          >
            {status.error}
          </p>
        )}

        {!status.loading && !status.error && order && (
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Main Content */}
            <div className="lg:col-span-2">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                <div>
                  <h1 className="font-sans text-3xl font-light tracking-tight text-cream sm:text-4xl">
                    #{order.orderNo}
                  </h1>
                  <p className="mt-1 text-sm font-light text-mist/70">
                    Placed {formatDate(order.placedAt)}
                  </p>
                </div>
                <StatusBadge status={order.status} />
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl shadow-ink/20">
                <h2 className="text-xs font-medium uppercase tracking-wider text-mist/60 mb-4">
                  Items
                </h2>
                <ul
                  className={
                    order.items.length > 1 ? "divide-y divide-white/10" : ""
                  }
                >
                  {order.items.map((item) => (
                    <OrderLine key={item.id} item={item} />
                  ))}
                </ul>

                <div className="mt-6 flex items-baseline justify-between pt-4">
                  <span className="text-sm font-light text-mist/70">Total</span>
                  <span className="text-2xl font-light tabular-nums text-cream">
                    {formatPrice(order.total)}
                  </span>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-1 space-y-6">
              <div className="sticky top-28 rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl shadow-ink/20 backdrop-blur-sm">
                <h2 className="text-xs font-medium uppercase tracking-wider text-mist/60">
                  Delivery address
                </h2>
                <address className="mt-4 text-sm font-light not-italic leading-relaxed text-sand">
                  {[order.name, order.phone].filter(Boolean).join(" · ")}
                  {(order.name || order.phone) && <br />}
                  {order.address}
                  <br />
                  {order.city}, {order.state} {order.postalCode}
                </address>

                {order.canCancel && (
                  <div className="mt-6 border-t border-white/10 pt-6">
                    <button
                      type="button"
                      onClick={() => setShowCancelModal(true)}
                      className="w-full rounded-xl border border-red-400/30 bg-transparent py-3 text-sm font-medium text-red-400 transition-all hover:bg-red-400/10 hover:border-red-400/50 active:scale-[0.98] cursor-pointer"
                    >
                      Cancel order
                    </button>
                  </div>
                )}

                {cancelling.error && (
                  <p
                    role="alert"
                    className="mt-4 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
                  >
                    {cancelling.error}
                  </p>
                )}

                {order.status === "cancelled" && (
                  <p className="mt-4 text-xs font-light text-mist/60">
                    This order was cancelled. Nothing was charged.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Cancel Modal */}
      {showCancelModal && (
        <CancelModal
          order={order}
          busy={cancelling.busy}
          onConfirm={handleCancel}
          onDismiss={() => setShowCancelModal(false)}
        />
      )}
    </main>
  );
}
