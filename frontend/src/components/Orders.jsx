/**
 * Order history, at /orders — everything you have bought, newest first.
 * The whole history arrives in one request and the tabs filter it client-side.
 */

import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { fetchOrders } from "../api/orders";
import { formatPrice, formatDate } from "../utils/format";
import StatusBadge, { IN_PROGRESS } from "./OrderStatus";

const TABS = [
  { key: "all", label: "All", matches: () => true },
  {
    key: "active",
    label: "In progress",
    matches: (order) => IN_PROGRESS.has(order.status),
  },
  {
    key: "delivered",
    label: "Delivered",
    matches: (order) => order.status === "delivered",
  },
  {
    key: "cancelled",
    label: "Cancelled",
    matches: (order) =>
      order.status === "cancelled" || order.status === "refunded",
  },
];

const THUMBNAIL_LIMIT = 3;
const countItems = (order) =>
  order.items.reduce((total, item) => total + item.quantity, 0);

function ListSkeleton() {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">
      {[0, 1, 2].map((row) => (
        <div
          key={row}
          className="h-28 border-b border-white/10 last:border-b-0 bg-stone/60 animate-pulse"
        />
      ))}
    </div>
  );
}

function Thumbnails({ items }) {
  const shown = items.slice(0, THUMBNAIL_LIMIT);
  const hidden = items.length - shown.length;

  return (
    <div className="flex items-center gap-3">
      {shown.map((item) => (
        <div
          key={item.id}
          className="h-16 w-12 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-stone/60"
        >
          {item.image ? (
            <img
              src={item.image}
              alt=""
              className="h-full w-full object-cover transition-transform hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[0.5rem] uppercase tracking-[0.15em] text-mist">
              No image
            </div>
          )}
        </div>
      ))}
      {hidden > 0 && (
        <span className="text-xs font-light text-mist/60 bg-white/5 px-3 py-1 rounded-full">
          +{hidden} more
        </span>
      )}
    </div>
  );
}

function OrderRow({ order }) {
  const items = countItems(order);

  return (
    <li className="flex flex-wrap items-center gap-4 border-b border-white/10 px-5 py-5 transition-colors last:border-b-0 hover:bg-white/5">
      <div className="min-w-0 flex-1 basis-full sm:basis-auto">
        <div className="flex items-center gap-3">
          <p className="text-sm font-medium text-cream">#{order.orderNo}</p>
          <StatusBadge status={order.status} />
        </div>
        <p className="mt-1 text-xs font-light text-mist/70">
          {formatDate(order.placedAt)} · {items}{" "}
          {items === 1 ? "item" : "items"}
        </p>
      </div>

      <Thumbnails items={order.items} />

      <div className="text-right">
        <p className="text-xs font-light text-mist/70">Total</p>
        <p className="text-sm font-medium tabular-nums text-cream">
          {formatPrice(order.total)}
        </p>
      </div>

      <Link
        to={`/orders/${order.id}`}
        className="ml-auto flex shrink-0 items-center gap-1 text-xs font-medium text-mist/60 transition-all hover:text-cream cursor-pointer"
      >
        View details
        <svg
          className="h-3 w-3"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5l7 7-7 7"
          />
        </svg>
      </Link>
    </li>
  );
}

function NoOrders() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="rounded-full bg-white/5 p-6 mb-4">
        <svg
          className="h-16 w-16 text-mist/40"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"
          />
          <circle cx="12" cy="7" r="4" />
        </svg>
      </div>
      <h2 className="text-2xl font-light text-cream">No orders yet</h2>
      <p className="mt-2 text-sm font-light text-mist/70">
        Looks like you haven&rsquo;t placed an order yet.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-xl border border-cream/30 bg-transparent px-8 py-3 text-sm font-medium tracking-wide text-cream transition-all hover:bg-cream hover:text-ink hover:shadow-lg hover:shadow-cream/10 active:scale-95 cursor-pointer"
      >
        Browse the collection
      </Link>
    </div>
  );
}

export default function Orders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState({ loading: true, error: "" });
  const [tab, setTab] = useState("all");

  useEffect(() => {
    let ignore = false;
    setStatus({ loading: true, error: "" });

    fetchOrders()
      .then((data) => {
        if (ignore) return;
        setOrders(data);
        setStatus({ loading: false, error: "" });
      })
      .catch((err) => {
        if (ignore) return;
        setStatus({ loading: false, error: err.message });
      });

    return () => {
      ignore = true;
    };
  }, []);

  if (!user) return <Navigate to="/login" replace />;

  const active = TABS.find((entry) => entry.key === tab) ?? TABS[0];
  const shown = orders.filter(active.matches);

  return (
    <main className="min-h-screen bg-gradient-to-b from-stone/30 to-ink/90">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-14 sm:pt-16 lg:pt-20 pb-8">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 mb-4">
          <div>
            <h1 className="font-sans text-2xl sm:text-3xl font-light tracking-tight text-cream">
              Your orders
            </h1>
            <p className="mt-0.5 text-sm font-light text-mist/70">
              Everything you&rsquo;ve ordered, newest first.
            </p>
          </div>
          <Link
            to="/"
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
            Continue shopping
          </Link>
        </div>

        {status.loading && <ListSkeleton />}

        {status.error && (
          <p
            role="alert"
            className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
          >
            {status.error}
          </p>
        )}

        {!status.loading && !status.error && orders.length === 0 && (
          <NoOrders />
        )}

        {!status.loading && !status.error && orders.length > 0 && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">
            {/* Tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-5 py-2.5">
              {TABS.map((entry) => {
                const count = orders.filter(entry.matches).length;
                const isActive = entry.key === tab;

                return (
                  <button
                    key={entry.key}
                    type="button"
                    onClick={() => setTab(entry.key)}
                    aria-pressed={isActive}
                    className={`rounded-full border px-4 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                      isActive
                        ? "border-cream bg-cream text-ink shadow-lg shadow-cream/20"
                        : "border-white/15 text-sand hover:border-cream/40 hover:bg-white/5"
                    }`}
                  >
                    {entry.label}
                    <span className={isActive ? "text-ink/60" : "text-mist/60"}>
                      {" "}
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Orders List */}
            {shown.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-light text-mist/70">
                  No {active.label.toLowerCase()} orders found.
                </p>
              </div>
            ) : (
              <ul>
                {shown.map((order) => (
                  <OrderRow key={order.id} order={order} />
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </main>
  );
}