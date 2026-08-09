/**
 * The admin order book, at /admin/orders. Every order placed, newest first,
 * with its status editable inline.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { fetchOrders, fetchOrderSummary } from "../../api/admin";
import { fetchReviews } from "../../api/reviews";
import { formatPrice, formatDate, formatPlainPrice } from "../../utils/format";
import { toast } from "react-toastify";
import { IN_PROGRESS, STATUS_STYLES } from "../OrderStatus";
import AdminLayout from "../../layouts/AdminLayout";
import OrderInvoice from "./OrderInvoice";
import StatCard from "./shared/StatCard";
import CopyButton from "./shared/CopyButton";
import { useQueryState } from "../../hooks/useQueryState";
import useInfiniteList from "../../hooks/useInfiniteList";
import { PAGE_LIMIT } from "../../config";
import { useDebounce } from "../../hooks/useDebounce";

const TABS = [
  { key: "all", label: "All", dot: "#e9e4da" },
  { key: "active", label: "In progress", dot: "#c98500" },
  { key: "delivered", label: "Delivered", dot: "#199e70" },
  { key: "closed", label: "Cancelled", dot: "#e05252" },
];

const STAT_ICON = {
  orders:
    "M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12A1.125 1.125 0 0119.75 21.75H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z",
  progress: "M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z",
  revenue:
    "M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33",
};

const GRID =
  "grid grid-cols-[2rem_minmax(0,1.3fr)_minmax(0,1.4fr)_minmax(0,0.8fr)_5rem_7rem_9rem] items-center gap-3";

function StatusPill({ status }) {
  const tone = STATUS_STYLES[status] ?? "border-white/15 text-mist";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.6rem] uppercase tracking-[0.15em] ${tone}`}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full bg-current"
      />
      {status}
    </span>
  );
}

const HIGHLIGHT_MS = 3000;

const PAYMENT_LINE = "COD";
const SHIPPING_LINE = "Standard · 2–3 days";

const PANEL_LABEL =
  "mb-2 text-[0.6rem] uppercase tracking-[0.15em] text-mist/60";
const PANEL_ROW = "flex items-start justify-between gap-6 py-1.5";

function OrderRow({
  order,
  expanded,
  highlighted,
  onToggle,
  onViewInvoice,
  hasReview,
  onPreviewImage,
}) {
  const navigate = useNavigate();

  return (
    <li
      id={`order-${order.id}`}
      className={`scroll-mt-24 transition-shadow duration-500 border-b border-white/5 last:border-b-0 ${
        highlighted
          ? "rounded-lg ring-2 ring-inset ring-sky-300/70"
          : "ring-0 ring-transparent"
      }`}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggle();
          }
        }}
        aria-expanded={expanded}
        aria-label={`Order ${order.orderNo} for ${order.customerName}, ${order.total}`}
        className={`${GRID} group cursor-pointer px-4 py-3 transition-colors hover:bg-white/[0.04] focus:bg-white/[0.04] focus:outline-none`}
      >
        <span
          className={`flex h-7 w-7 items-center justify-center rounded text-lg text-mist transition-all select-none ${
            expanded ? "rotate-90 text-sand" : ""
          }`}
          style={{ lineHeight: 1 }}
        >
          ›
        </span>

        <div>
          <div className="flex items-center gap-1">
            <p
              className="font-mono text-xs text-sand font-medium transition-colors group-hover:text-sand"
              title={order.orderNo}
            >
              {order.orderNo}
            </p>
            <CopyButton
              text={order.orderNo}
              toastMessage={`Order ID ${order.orderNo} copied!`}
              ariaLabel="Copy order ID"
              className="p-0.5 text-mist/50 hover:text-cream"
            />
          </div>
          <p className="mt-0.5 text-[0.65rem] font-light text-mist/50">
            {formatDate(order.placedAt)}
          </p>
        </div>

        <div className="min-w-0">
          <p
            className="truncate text-sm font-light text-cream"
            title={order.customerName}
          >
            {order.customerName}
          </p>
          <p
            className="mt-0.5 truncate text-xs font-light text-mist/50"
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
          {order.unitCount}
        </p>

        <p className="text-center text-sm font-light tabular-nums text-cream">
          {formatPlainPrice(order.total)}
        </p>

        <div className="flex justify-center">
          <StatusPill status={order.status} />
        </div>
      </div>

      {expanded && (
        <div className="grid gap-10 border-t border-white/5 bg-ink/30 px-3 py-5 pl-11 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div>
            <p className={PANEL_LABEL}>Items ({order.items.length})</p>
            <ul>
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-4 border-b border-white/5 py-2.5 last:border-b-0"
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt=""
                      crossOrigin="anonymous"
                      onClick={() => onPreviewImage(item.image)}
                      className="h-12 w-10 shrink-0 rounded object-cover cursor-zoom-in hover:opacity-80 transition-opacity"
                    />
                  ) : (
                    <div className="h-12 w-10 shrink-0 rounded bg-white/5" />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="truncate text-sm font-light text-cream">
                        {item.name}
                      </p>
                      {item.productCode && (
                        <span className="shrink-0 font-mono text-[0.6rem] text-sand/60 border border-sand/20 rounded px-1 py-0.5 text-center">
                          {item.productCode}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs font-light text-mist/50">
                      {["Qty " + item.quantity, item.colour, item.size]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>

                  <span className="shrink-0 text-sm font-light tabular-nums text-mist/80">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className={PANEL_LABEL}>Order details</p>

            <dl className="text-sm font-light">
              <div className={PANEL_ROW}>
                <dt className="text-mist/60">Payment</dt>
                <dd className="text-right text-cream">{PAYMENT_LINE}</dd>
              </div>
              <div className={PANEL_ROW}>
                <dt className="text-mist/60">Shipping</dt>
                <dd className="text-right text-cream">{SHIPPING_LINE}</dd>
              </div>
              <div className={PANEL_ROW}>
                <dt className="shrink-0 text-mist/60">Ships to</dt>
                <dd className="text-right leading-relaxed text-cream">
                  {order.address}
                  {order.phone && (
                    <span className="block text-mist/60">{order.phone}</span>
                  )}
                </dd>
              </div>
              <div
                className={`${PANEL_ROW} mt-1 border-t border-white/10 pt-3`}
              >
                <dt className="text-mist/60">Order total</dt>
                <dd className="text-right tabular-nums text-cream">
                  {formatPrice(order.total)}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled
                title="Not available yet"
                className="rounded-lg bg-cream px-4 py-2 text-xs font-light text-ink transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
              >
                Mark as shipped
              </button>
              <button
                type="button"
                onClick={onViewInvoice}
                className="rounded-lg border border-white/15 px-4 py-2 text-xs font-light text-cream transition-colors hover:border-cream/40 hover:bg-white/5"
              >
                View invoice
              </button>
              {hasReview ? (
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/admin/reviews?search=${encodeURIComponent(order.orderNo)}`,
                    )
                  }
                  className="rounded-lg border border-white/15 px-4 py-2 text-xs font-light text-cream transition-colors hover:border-cream/40 hover:bg-white/5"
                >
                  Read Review
                </button>
              ) : (
                <span className="inline-flex items-center text-xs font-light text-mist/40 py-2">
                  No reviews exist
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </li>
  );
}

export default function AdminOrders() {
  const [reviews, setReviews] = useState([]);
  const [tab, setTab] = useQueryState("tab", "all");
  const [search, setSearch] = useQueryState("search", "");
  const debouncedSearch = useDebounce(search);
  const [expanded, setExpanded] = useState(() => new Set());
  const [highlighted, setHighlighted] = useState(null);
  const [invoiceId, setInvoiceId] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const focused = useRef(null);
  const sentinelRef = useRef(null);

  const filters = useMemo(
    () => ({
      ...(tab !== "all" ? { status: tab } : {}),
      ...(debouncedSearch ? { search: debouncedSearch.trim() } : {}),
    }),
    [tab, debouncedSearch],
  );

  const fetchFn = useCallback((params) => fetchOrders(params), []);

  const {
    items: orders,
    hasMore,
    loading,
    error,
    loadMore,
    reset,
  } = useInfiniteList(fetchFn, { limit: PAGE_LIMIT, filters });

  const firstMount = useRef(true);
  useEffect(() => {
    if (firstMount.current) {
      firstMount.current = false;
      return;
    }
    reset();
  }, [tab, debouncedSearch]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!loading && !orders.length && !error) loadMore();
  }, [orders.length, loading, error]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && hasMore && !loading) loadMore();
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, loadMore]);

  useEffect(() => {
    let ignore = false;
    fetchReviews()
      .then((data) => {
        if (ignore) return;
        setReviews(data.data ?? []);
      })
      .catch((err) => console.error("Failed to load reviews:", err));
    return () => {
      ignore = true;
    };
  }, []);

  const reviewsMap = useMemo(() => {
    const set = new Set();
    reviews.forEach((r) => {
      if (r.orderId) set.add(Number(r.orderId));
    });
    return set;
  }, [reviews]);

  useEffect(() => {
    const customer = searchParams.get("customer");
    if (!customer) return;
    setSearchParams({ search: customer, tab: "all" }, { replace: true });
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const wanted = Number(searchParams.get("order"));
    if (!wanted || focused.current === wanted) return;
    if (!orders.some((o) => o.id === wanted)) return;

    focused.current = wanted;
    setExpanded((prev) => new Set(prev).add(wanted));
    setHighlighted(wanted);
    setSearchParams({}, { replace: true });

    const frame = requestAnimationFrame(() =>
      document
        .getElementById(`order-${wanted}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [orders, searchParams, setSearchParams]);

  useEffect(() => {
    if (highlighted === null) return;
    const timer = setTimeout(() => setHighlighted(null), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [highlighted]);

  useEffect(() => {
    if (invoiceId) {
      document.body.style.overflow = "hidden";
      document.body.style.paddingRight = "0px";
    } else {
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
    }
    return () => {
      document.body.style.overflow = "";
      document.body.style.paddingRight = "";
    };
  }, [invoiceId]);

  const toggle = (id) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const [ordSummary, setOrdSummary] = useState(null);

  useEffect(() => {
    fetchOrderSummary()
      .then(setOrdSummary)
      .catch((err) => console.error("Error loading order summary:", err));
  }, []);

  const totals = useMemo(
    () => ({
      orders: ordSummary?.totalOrders ?? orders.length,
      inProgress: ordSummary?.inProgress,
      revenue:
        ordSummary?.grossRevenue ?? orders.reduce((sum, o) => sum + o.total, 0),
    }),
    [orders, ordSummary],
  );

  const invoiceOrder = useMemo(
    () => orders.find((o) => o.id === invoiceId),
    [orders, invoiceId],
  );

  return (
    <AdminLayout
      title="Orders"
      subtitle="Fulfill, track, and update every purchase."
    >
      {loading && orders.length === 0 && (
        <div className="mt-6 space-y-2">
          {[0, 1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-14 animate-pulse rounded-lg border border-white/10 bg-stone/60"
            />
          ))}
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="mt-6 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
        >
          {error}
        </p>
      )}

      {!error && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              label="Total orders"
              value={totals.orders}
              hint="All-time bookings"
              accent="#3987e5"
              icon={STAT_ICON.orders}
            />
            <StatCard
              label="In progress"
              value={totals.inProgress}
              hint="Pending, confirmed, shipped"
              accent="#c98500"
              icon={STAT_ICON.progress}
            />
            <StatCard
              label="Gross revenue"
              value={formatPrice(totals.revenue)}
              title={formatPrice(totals.revenue)}
              hint="Delivered + in progress"
              accent="#199e70"
              icon={STAT_ICON.revenue}
              highlight
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {TABS.map((entry) => {
                const isActive = entry.key === tab;
                return (
                  <button
                    key={entry.key}
                    type="button"
                    onClick={() => setTab(entry.key)}
                    aria-pressed={isActive}
                    className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-light transition-colors ${
                      isActive
                        ? "border-white/25 bg-white/[0.06] text-cream"
                        : "border-white/10 bg-white/[0.02] text-mist hover:border-white/20 hover:text-cream"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: entry.dot }}
                    />
                    {entry.label}
                  </button>
                );
              })}
            </div>

            <div className="relative">
              <label className="sr-only" htmlFor="order-search">
                Search orders
              </label>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mist/50"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35m2.1-5.4a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0z"
                />
              </svg>
              <input
                id="order-search"
                type="search"
                value={search || ""}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by order ID or customer"
                className="w-70 rounded-full border border-white/10 bg-white/[0.02] py-2 pl-11 pr-4 text-sm font-light text-cream placeholder-mist/50 transition-colors focus:border-sand/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
            <div
              className={`${GRID} border-b border-white/10 bg-white/[0.03] px-4 pt-2 pb-1 text-[0.6rem] uppercase tracking-[0.15em] text-mist/60`}
            >
              <span />
              <span>Order</span>
              <span>Customer</span>
              <span>City</span>
              <span className="text-center">Items</span>
              <span className="text-center">Total (Rs)</span>
              <span className="text-center">Status</span>
            </div>

            {orders.length === 0 && !loading ? (
              <p className="px-4 py-14 text-center text-sm font-light text-mist/70">
                No orders match that filter.
              </p>
            ) : (
              <ul>
                {orders.map((order) => (
                  <OrderRow
                    key={order.id}
                    order={order}
                    expanded={expanded.has(order.id)}
                    highlighted={highlighted === order.id}
                    onToggle={() => toggle(order.id)}
                    onViewInvoice={() => setInvoiceId(order.id)}
                    hasReview={reviewsMap.has(order.id)}
                    onPreviewImage={setPreviewImage}
                  />
                ))}
              </ul>
            )}
            {loading && orders.length > 0 && (
              <div className="py-4 text-center text-xs font-light text-mist/60 animate-pulse">
                Loading more orders...
              </div>
            )}
            <div ref={sentinelRef} className="h-1" aria-hidden="true" />
          </div>
        </>
      )}

      {invoiceOrder && (
        <OrderInvoice order={invoiceOrder} onClose={() => setInvoiceId(null)} />
      )}

      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm cursor-zoom-out animate-fade-in"
        >
          <img
            src={previewImage}
            alt="Preview"
            crossOrigin="anonymous"
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl transition-transform duration-200 transform scale-100 hover:scale-105"
          />
        </div>
      )}
    </AdminLayout>
  );
}
