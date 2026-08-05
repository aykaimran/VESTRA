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
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="lg:col-span-2 h-80 rounded-2xl border border-white/10 bg-stone/60 animate-pulse" />
      <div className="lg:col-span-1 h-56 rounded-2xl border border-white/10 bg-stone/60 animate-pulse" />
    </div>
  );
}

function OrderLine({ item }) {
  return (
    <Link
      to={`/products/${item.productId}`}
      className="flex items-center gap-4 border-b border-white/10 px-5 py-4 transition-colors last:border-b-0 hover:bg-white/5 cursor-pointer no-underline"
    >
      <div className="h-16 w-12 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-stone/60">
        {item.image ? (
          <img
            src={item.image}
            alt={item.name}
            crossOrigin="anonymous"
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-[0.5rem] uppercase tracking-[0.1em] text-mist">
            No image
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-cream transition-colors hover:text-sand">
          {item.name}
        </span>
        <p className="mt-0.5 text-xs font-light text-mist/60">
          {[item.colour, item.size].filter(Boolean).join(" · ")}
        </p>
        <p className="mt-0.5 text-xs font-light text-mist/60">
          {formatPrice(item.price)}
          <span className="text-mist/50"> × {item.quantity}</span>
        </p>
      </div>

      <p className="w-24 shrink-0 text-right text-sm font-medium tabular-nums text-cream">
        {formatPrice(item.price * item.quantity)}
      </p>
    </Link>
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

  const subtotal = order
    ? order.items.reduce((sum, item) => sum + item.price * item.quantity, 0)
    : 0;

  return (
    <main className="min-h-screen bg-gradient-to-b from-stone/30 to-ink/90">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-14 sm:pt-16 lg:pt-20 pb-8">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 mb-4">
          <div>
            <h1 className="font-sans text-2xl sm:text-3xl font-light tracking-tight text-cream">
              {status.loading ? "Order" : `#${order?.orderNo ?? ""}`}
            </h1>
            <p className="mt-0.5 text-sm font-light text-mist/70">
              {order ? `Placed ${formatDate(order.placedAt)}` : "Order details"}
            </p>
          </div>
          <Link
            to="/orders"
            className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-mist/60 transition-all hover:text-cream cursor-pointer"
          >
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            Back to orders
          </Link>
        </div>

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
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Items */}
            <div className="lg:col-span-2">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/10 px-5 py-2.5">
                  <span className="text-xs font-medium uppercase tracking-wider text-mist/50">
                    Items
                  </span>
                  <StatusBadge status={order.status} />
                </div>

                <ul>
                  {order.items.map((item) => (
                    <OrderLine key={item.id} item={item} />
                  ))}
                </ul>

                <dl className="mt-5 space-y-2.5 border-t border-white/10 px-5 pt-4 pb-2 text-sm font-light">
                  <div className="flex justify-between">
                    <dt className="text-mist/60">Payment</dt>
                    <dd className="text-mist/80">COD</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-mist/60">Subtotal</dt>
                    <dd className="tabular-nums text-mist/80">
                      {formatPrice(subtotal)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-mist/60">Estimated tax</dt>
                    <dd className="tabular-nums text-mist/80">
                      {formatPrice(0)}
                    </dd>
                  </div>
                  {order.discountAmount > 0 && (
                    <div className="flex justify-between">
                      <dt className="flex items-center gap-1.5 text-emerald-400">
                        <svg
                          className="h-3.5 w-3.5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                          />
                        </svg>
                        Discount{" "}
                        {order.discountCode ? `(${order.discountCode})` : ""}
                      </dt>
                      <dd className="font-medium text-emerald-400">
                        −{formatPrice(order.discountAmount)}
                      </dd>
                    </div>
                  )}
                </dl>

                <div className="flex items-center justify-between border-t border-white/10 px-5 py-4">
                  <div>
                    <span className="block text-sm font-light text-mist/70">
                      Total
                    </span>
                    <span className="block text-xs font-light text-mist/40">
                      Incl. estimated tax
                    </span>
                  </div>
                  <span className="text-xl font-light tabular-nums text-cream">
                    {formatPrice(order.total)}
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-1">
              <div className="sticky top-24 rounded-2xl border border-white/10 bg-white/5 p-5 shadow-xl shadow-ink/20 backdrop-blur-sm">
                <h2 className="text-sm font-medium uppercase tracking-wider text-mist/60 mb-4">
                  Delivery address
                </h2>
                <address className="text-sm font-light not-italic leading-relaxed text-sand">
                  {[order.name, order.phone].filter(Boolean).join(" · ")}
                  {(order.name || order.phone) && <br />}
                  {order.address}
                  <br />
                  {order.city}, {order.state} {order.postalCode}
                </address>

                {order.canCancel && (
                  <div className="mt-4 border-t border-white/10 pt-4">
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

                <div className="mt-4 space-y-1.5 border-t border-white/10 pt-3">
                  <div className="flex items-center gap-2 text-xs text-mist/50">
                    <svg
                      className="h-3.5 w-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                      />
                    </svg>
                    <span>Secure, encrypted checkout</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-mist/50">
                    <svg
                      className="h-3.5 w-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                      />
                    </svg>
                    <span>7-day easy returns</span>
                  </div>
                </div>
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
