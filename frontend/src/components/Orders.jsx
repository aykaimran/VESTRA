/**
 * Order history, at /orders — everything you have bought, newest first.
 * Now with pagination and infinite scroll.
 */

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { fetchOrders } from "../api/orders";
import { formatPrice, formatDate } from "../utils/format";
import StatusBadge, { IN_PROGRESS } from "./OrderStatus";
import ReviewForm from "./ReviewForm";
import { PAGE_LIMIT } from "../config";
import { useDebounce } from "../hooks/useDebounce";
import { useQueryState } from "../hooks/useQueryState";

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

function OrderRow({ order, onGiveReview }) {
  const items = countItems(order);
  const allReviewed =
    order.items.length > 0 && order.items.every((item) => item.isReviewed);

  return (
    <li className="flex flex-wrap items-center gap-4 border-b border-white/10 px-5 py-4 transition-colors last:border-b-0 hover:bg-white/5">
      <Link
        to={`/orders/${order.id}`}
        className="flex flex-1 flex-wrap items-center gap-4 cursor-pointer min-w-0"
      >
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
      </Link>

      <div className="flex items-center gap-4 ml-auto">
        {allReviewed ? (
          <div className="flex items-center gap-1.5 rounded-full border border-green-400/30 bg-green-400/5 px-3 py-1.5">
            <svg
              aria-hidden="true"
              className="h-3.5 w-3.5 text-green-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span className="text-xs font-medium text-green-300 whitespace-nowrap">
              All items reviewed
            </span>
          </div>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onGiveReview(order);
            }}
            className="flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/5 px-3 py-1.5 text-xs font-medium text-amber-300 transition-all hover:border-amber-400/50 hover:bg-amber-400/10 whitespace-nowrap"
          >
            <svg
              aria-hidden="true"
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.562.562 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
              />
            </svg>
            Give Review
          </button>
        )}

        <Link to={`/orders/${order.id}`} className="text-right cursor-pointer">
          <p className="text-sm font-medium tabular-nums text-cream">
            {formatPrice(order.total)}
          </p>
        </Link>

        <Link
          to={`/orders/${order.id}`}
          className="flex items-center gap-1 text-xs font-medium text-mist/60 transition-all hover:text-cream whitespace-nowrap"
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
      </div>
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
  const [stats, setStats] = useState({
    all: 0,
    active: 0,
    delivered: 0,
    cancelled: 0,
  });
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hasMore, setHasMore] = useState(true);
  const [tab, setTab] = useQueryState("tab", "all");
  const [search, setSearch] = useQueryState("search", "");
  const debouncedSearch = useDebounce(search);
  const [reviewingOrder, setReviewingOrder] = useState(null);
  const sentinelRef = useRef(null);
  const cursorRef = useRef(0);
  const isLoadingMore = useRef(false);

  useEffect(() => {
    document.documentElement.classList.add("scroll-none");
    document.body.classList.add("scroll-none");
    return () => {
      document.documentElement.classList.remove("scroll-none");
      document.body.classList.remove("scroll-none");
    };
  }, []);

  const resetList = useCallback(() => {
    setOrders([]);
    setTotal(0);
    cursorRef.current = 0;
    setHasMore(true);
    isLoadingMore.current = false;
  }, []);

  const loadMore = useCallback(
    async (isReset = false) => {
      if (isLoadingMore.current) return;
      if (!isReset && !hasMore) return;

      isLoadingMore.current = true;
      setLoading(true);

      try {
        const status = tab === "all" ? undefined : tab;
        const currentCursor = isReset ? 0 : cursorRef.current;
        const params = {
          pagination: { cursor: currentCursor, limit: PAGE_LIMIT },
          ...(status ? { status } : {}),
          ...(debouncedSearch ? { search: debouncedSearch.trim() } : {}),
        };

        const result = await fetchOrders(params);

        const newOrders = result.data || result.rows || [];
        const totalCount = result.pagination?.total ?? result.total ?? 0;
        const nextCursor = result.pagination?.nextCursor ?? null;

        if (result.stats) {
          setStats(result.stats);
        }

        if (currentCursor === 0) {
          setOrders(newOrders);
        } else {
          setOrders((prev) => [...prev, ...newOrders]);
        }

        setTotal(totalCount);

        if (
          nextCursor === null ||
          nextCursor === undefined ||
          newOrders.length === 0
        ) {
          setHasMore(false);
        } else {
          setHasMore(true);
          cursorRef.current = nextCursor;
        }

        setError("");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
        isLoadingMore.current = false;
      }
    },
    [tab, debouncedSearch, hasMore],
  );

  // Reset when filters change
  useEffect(() => {
    resetList();
    // Load first page with new filters bypassing pagination stale check
    loadMore(true);
  }, [tab, debouncedSearch, resetList]); // eslint-disable-line react-hooks/exhaustive-deps

  // Infinite scroll observer
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && hasMore && !loading) {
          loadMore();
        }
      },
      { rootMargin: "200px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, loadMore]);

  if (!user) return <Navigate to="/login" replace />;

  const active = TABS.find((entry) => entry.key === tab) ?? TABS[0];
  const shown = orders;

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
              {total > 0
                ? `${total} order${total > 1 ? "s" : ""}`
                : "Everything you've ordered, newest first."}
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

        {loading && orders.length === 0 && <ListSkeleton />}

        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
          >
            {error}
          </p>
        )}

        {!loading &&
          !error &&
          orders.length === 0 &&
          tab === "all" &&
          !debouncedSearch && <NoOrders />}

        {!loading &&
          !error &&
          (orders.length > 0 || tab !== "all" || debouncedSearch) && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">
              {/* Tabs */}
              <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-5 py-2.5">
                {TABS.map((entry) => {
                  const count = stats[entry.key] ?? 0;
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
                      <span
                        className={isActive ? "text-ink/60" : "text-mist/60"}
                      >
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
                    <OrderRow
                      key={order.id}
                      order={order}
                      onGiveReview={setReviewingOrder}
                    />
                  ))}
                </ul>
              )}

              {/* Loading indicator for more items */}
              {loading && orders.length > 0 && (
                <div className="py-4 text-center text-xs font-light text-mist/60 animate-pulse">
                  Loading more orders...
                </div>
              )}

              {/* Sentinel for infinite scroll */}
              <div ref={sentinelRef} className="h-1" aria-hidden="true" />
            </div>
          )}
      </div>

      {reviewingOrder && (
        <ReviewForm
          order={reviewingOrder}
          onDismiss={() => setReviewingOrder(null)}
          onSubmit={(newReview) => {
            setOrders((prevOrders) =>
              prevOrders.map((o) => {
                if (o.id === reviewingOrder.id) {
                  return {
                    ...o,
                    items: o.items.map((item) => {
                      if (item.productId === newReview.productId) {
                        return { ...item, isReviewed: true };
                      }
                      return item;
                    }),
                  };
                }
                return o;
              }),
            );
          }}
        />
      )}
    </main>
  );
}
