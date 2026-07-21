/**
 * The admin order book, at /admin/orders. Every order placed, newest first,
 * with its status editable inline.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { fetchOrders, updateOrderStatus } from "../../api/admin";
import { formatPrice, formatDate } from "../../utils/format";
import { toast } from "react-toastify";
import StatusBadge, { IN_PROGRESS } from "../OrderStatus";
import AdminLayout from "../../layouts/AdminLayout";

const STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

const TABS = [
  { key: "all", label: "All", matches: () => true },
  {
    key: "active",
    label: "In progress",
    matches: (o) => IN_PROGRESS.has(o.status),
  },
  {
    key: "delivered",
    label: "Delivered",
    matches: (o) => o.status === "delivered",
  },
  {
    key: "closed",
    label: "Cancelled",
    matches: (o) => o.status === "cancelled" || o.status === "refunded",
  },
];
const GRID =
  "grid grid-cols-[2rem_minmax(0,1.3fr)_minmax(0,1.4fr)_minmax(0,0.8fr)_5rem_7rem_8rem_9rem] items-center gap-3";

const HIGHLIGHT_MS = 3000; // 3 seconds of blue ring after deep-linking to an order

function OrderRow({ order, expanded, highlighted, onToggle, onStatusChange }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const change = async (status) => {
    setSaving(true);
    setError("");
    try {
      const updated = await updateOrderStatus(order.id, status);
      onStatusChange(updated);
      toast.success(`${order.orderNo} is now ${updated.status}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <li
      id={`order-${order.id}`}
      className={`scroll-mt-24 border-b border-white/5 transition-shadow duration-500 last:border-b-0 ${
        highlighted
          ? "rounded-lg ring-2 ring-inset ring-sky-300/70"
          : "ring-0 ring-transparent"
      }`}
    >
      <div
        className={`${GRID} px-3 py-3 transition-colors hover:bg-white/[0.03]`}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          aria-label={
            expanded ? `Collapse ${order.orderNo}` : `Expand ${order.orderNo}`
          }
          className="flex h-7 w-7 items-center justify-center rounded text-mist transition-colors hover:bg-white/10 hover:text-cream"
        >
          <span
            className={`transition-transform ${expanded ? "rotate-90" : ""}`}
          >
            ›
          </span>
        </button>

        <div className="min-w-0">
          <p
            className="truncate text-sm font-light text-cream"
            title={order.orderNo}
          >
            {order.orderNo}
          </p>
          <p className="mt-0.5 text-xs font-light text-mist/50">
            {formatDate(order.placedAt)}
          </p>
        </div>

        <div className="min-w-0">
          <p
            className="truncate text-sm font-light text-sand"
            title={order.customerName}
          >
            {order.customerName}
          </p>
          <p
            className="truncate text-xs font-light text-mist/50"
            title={order.customerEmail}
          >
            {order.customerEmail}
          </p>
        </div>

        <p
          className="truncate text-sm font-light text-mist/70"
          title={order.address}
        >
          {order.city || "—"}
        </p>

        <p className="text-center text-xs font-light text-mist/60 tabular-nums">
          {order.unitCount} item{order.unitCount === 1 ? "" : "s"}
        </p>

        <p className="text-right text-sm font-light tabular-nums text-cream">
          {formatPrice(order.total)}
        </p>

        <div className="flex justify-center">
          <StatusBadge status={order.status} />
        </div>

        <div className="flex justify-end">
          <label className="sr-only" htmlFor={`status-${order.id}`}>
            Change status of {order.orderNo}
          </label>
          <select
            id={`status-${order.id}`}
            value={order.status}
            disabled={saving}
            onChange={(e) => change(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-ink/60 px-2.5 py-1.5 text-xs text-cream transition-colors focus:border-sand/60 focus:outline-none disabled:opacity-50"
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <p role="alert" className="px-3 pb-2 text-xs font-light text-red-400">
          {error}
        </p>
      )}

      {expanded && (
        <div className="grid gap-6 border-t border-white/5 bg-ink/30 px-3 py-4 pl-11 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div>
            <p className="mb-2 text-[0.6rem] uppercase tracking-[0.15em] text-mist/60">
              Items
            </p>
            <ul className="space-y-1.5">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-baseline justify-between gap-4 text-sm"
                >
                  <span className="min-w-0 truncate font-light text-cream">
                    {item.name}
                    {[item.colour, item.size].filter(Boolean).length > 0 && (
                      <span className="text-mist/50">
                        {" "}
                        : {[item.colour, item.size].filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 font-light tabular-nums text-mist/70">
                    {formatPrice(item.price)} × {item.quantity}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="mb-2 text-[0.6rem] uppercase tracking-[0.15em] text-mist/60">
              Deliver to
            </p>
            <p className="text-sm font-light leading-relaxed text-sand">
              {order.address}
            </p>
            {order.phone && (
              <p className="mt-1 text-sm font-light text-mist/70">
                {order.phone}
              </p>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState({ loading: true, error: "" });
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(() => new Set());
  const [highlighted, setHighlighted] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const focused = useRef(null);

  useEffect(() => {
    let ignore = false;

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

  useEffect(() => {
    const wanted = Number(searchParams.get("order")); //get order id from url
    if (!wanted || focused.current === wanted) return; //already focused on this order, do nothing
    if (!orders.some((o) => o.id === wanted)) return; //order not found, do nothing

    focused.current = wanted; //mark this order as focused so we don't focus it again on rerender
    setExpanded((prev) => new Set(prev).add(wanted)); // expand the order row
    setHighlighted(wanted);
    setSearchParams({}, { replace: true }); //keep the deep link out of the history

    const frame = requestAnimationFrame(() => //scrolling animation
      document
        .getElementById(`order-${wanted}`)// get the order row
        ?.scrollIntoView({ behavior: "smooth", block: "center" }), //scroll to the order row
    );
    return () => cancelAnimationFrame(frame);
  }, [orders, searchParams, setSearchParams]);

  useEffect(() => {
    if (highlighted === null) return;
    const timer = setTimeout(() => setHighlighted(null), HIGHLIGHT_MS); //start timer when highlight change and set it null when it ends
    return () => clearTimeout(timer);
  }, [highlighted]);

  const toggle = (id) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const applyStatus = (updated) =>
    setOrders((prev) =>
      prev.map((o) =>
        o.id === updated.id ? { ...o, status: updated.status } : o,
      ),
    );

  const revenue = useMemo(
    //calculates revenue from all orders that are not cancelled or refunded
    () =>
      orders
        .filter((o) => o.status !== "cancelled" && o.status !== "refunded")
        .reduce((sum, o) => sum + o.total, 0),
    [orders],
  );

  const active = TABS.find((t) => t.key === tab) ?? TABS[0];

  const shown = useMemo(() => {
    //without usememo is runs on every rerender
    const needle = search.trim().toLowerCase();
    return orders.filter(
      (o) =>
        active.matches(o) && //match active filter
        (!needle ||
          o.orderNo.toLowerCase().includes(needle) ||
          o.customerName.toLowerCase().includes(needle) ||
          o.customerEmail.toLowerCase().includes(needle)),
    );
  }, [orders, active, search]);

  return (
    <AdminLayout title="Orders" subtitle="Every order placed, newest first.">
      {status.loading && (
        <div className="mt-6 space-y-2">
          {[0, 1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-14 rounded-lg border border-white/10 bg-stone/60 animate-pulse"
            />
          ))}
        </div>
      )}

      {status.error && (
        <p
          role="alert"
          className="mt-6 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
        >
          {status.error}
        </p>
      )}

      {!status.loading && !status.error && (
        <>
          <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
            <div className="flex gap-10">
              <div>
                <p className="text-2xl font-light tabular-nums text-cream">
                  {orders.length}
                </p>
                <p className="mt-0.5 text-[0.65rem] uppercase tracking-[0.15em] text-mist/60">
                  Orders
                </p>
              </div>
              <div>
                <p className="text-2xl font-light tabular-nums text-cream">
                  {orders.filter((o) => IN_PROGRESS.has(o.status)).length}
                </p>
                <p className="mt-0.5 text-[0.65rem] uppercase tracking-[0.15em] text-mist/60">
                  In progress
                </p>
              </div>
              <div>
                <p className="text-2xl font-light tabular-nums text-cream">
                  {formatPrice(revenue)}
                </p>
                <p className="mt-0.5 text-[0.65rem] uppercase tracking-[0.15em] text-mist/60">
                  Revenue
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {TABS.map((entry) => {
                const isActive = entry.key === tab;
                return (
                  <button
                    key={entry.key}
                    type="button"
                    onClick={() => setTab(entry.key)}
                    aria-pressed={isActive}
                    className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition-all ${
                      isActive
                        ? "border-cream bg-cream text-ink"
                        : "border-white/15 text-sand hover:border-cream/40 hover:bg-white/5"
                    }`}
                  >
                    {entry.label}
                    <span className={isActive ? "text-ink/60" : "text-mist/60"}>
                      {" "}
                      ({orders.filter(entry.matches).length})
                    </span>
                  </button>
                );
              })}
              <label className="sr-only" htmlFor="order-search">
                Search orders
              </label>
              <input
                id="order-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Order no, name or email"
                className="w-56 rounded-xl border border-white/10 bg-ink/60 px-4 py-2.5 text-sm text-cream placeholder-mist/60 transition-colors focus:border-sand/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
            <div
              className={`${GRID} border-b border-white/10 bg-white/[0.03] px-3 py-2.5 text-[0.6rem] uppercase tracking-[0.15em] text-mist/60`}
            >
              <span />
              <span>Order</span>
              <span>Customer</span>
              <span>Ships to</span>
              <span className="text-center">Items</span>
              <span className="text-right">Total</span>
              <span className="text-center">Status</span>
              <span className="text-right">Change</span>
            </div>

            {shown.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm font-light text-mist/70">
                {orders.length === 0
                  ? "No orders have been placed yet."
                  : "No orders match that filter."}
              </p>
            ) : (
              <ul>
                {shown.map((order) => (
                  <OrderRow
                    key={order.id}
                    order={order}
                    expanded={expanded.has(order.id)}
              highlighted={highlighted === order.id}
                    onToggle={() => toggle(order.id)}
                    onStatusChange={applyStatus}
                  />
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </AdminLayout>
  );
}
