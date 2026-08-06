/**
 * Admin Reviews page — /admin/reviews
 * Shows all customer reviews in a table with chevron-based in-row expansion.
 * Clicking a row expands it to reveal the full review content and a details
 * panel (rating, product, customer, order, date). Images open a lightbox.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AdminLayout from "../../layouts/AdminLayout";
import StatCard from "./shared/StatCard";
import { useQueryState } from "../../utils/useQueryState";
import ConfirmDialog from "./shared/ConfirmDialog";
import { fetchReviews, deleteReview } from "../../api/reviews";
import { toast } from "react-toastify";

const HIGHLIGHT_MS = 3000;

const STAT_ICON = {
  reviews:
    "M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.562.562 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z",
  rating:
    "M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z",
  products:
    "M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9",
};

/* ─── Shared sub-components ─────────────────────────────────────────────── */

const StarIcon = ({ filled }) => (
  <svg
    aria-hidden="true"
    className={`h-3.5 w-3.5 shrink-0 ${filled ? "text-amber-400" : "text-white/15"}`}
    viewBox="0 0 20 20"
    fill="currentColor"
  >
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
  </svg>
);

function StarDisplay({ rating }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <StarIcon key={star} filled={star <= rating} />
      ))}
    </div>
  );
}

function HeadCell({
  label,
  align = "left",
  sortable = false,
  onSort,
  sortDirection,
}) {
  const alignClass =
    align === "center"
      ? "justify-center"
      : align === "right"
        ? "justify-end"
        : "justify-start";

  return (
    <button
      onClick={sortable ? onSort : undefined}
      className={`flex items-center ${alignClass} text-[0.6rem] uppercase leading-none tracking-[0.15em] text-mist/60 h-full w-full ${
        sortable
          ? "hover:text-cream transition-colors cursor-pointer"
          : "cursor-default"
      }`}
    >
      {label}
      {sortable && (
        <span className="ml-1 inline-block">
          {sortDirection === "asc" && (
            <svg
              className="h-3 w-3"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 15l7-7 7 7"
              />
            </svg>
          )}
          {sortDirection === "desc" && (
            <svg
              className="h-3 w-3"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M19 9l-7 7-7-7"
              />
            </svg>
          )}
          {!sortDirection && (
            <svg
              className="h-3 w-3 opacity-40"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M7 16l5-5 5 5"
              />
            </svg>
          )}
        </span>
      )}
    </button>
  );
}

// Responsive grid: on small screens show chevron + product + rating + delete
// On md+ screens show all columns
const GRID =
  "grid items-center gap-x-4 " +
  "grid-cols-[2rem_minmax(0,1fr)_5rem_2.5rem] " +
  "md:grid-cols-[2rem_minmax(0,2fr)_5.5rem_minmax(0,1.4fr)_9rem_2.5rem]";

function ReviewRow({
  review,
  expanded,
  highlighted,
  onToggle,
  onDelete,
  onPreviewImage,
  navigate,
}) {
  const formattedDate = review.createdAt
    ? new Date(review.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "—";

  const handleProductClick = (e) => {
    e.stopPropagation();
    navigate(`/admin/products?product=${review.productId}`);
  };

  const handleOrderClick = (e) => {
    e.stopPropagation();
    navigate(`/admin/orders?order=${review.orderId}`);
  };

  const handleUserClick = (e) => {
    e.stopPropagation();
    navigate(`/admin/users?user=${review.userId}`);
  };

  const handleDeleteClick = (e) => {
    e.stopPropagation();
    onDelete(review.id);
  };

  return (
    <li
      id={`review-${review.id}`}
      className={`scroll-mt-24 border-b border-white/5 last:border-b-0 transition-shadow duration-500 ${
        highlighted
          ? "rounded-lg ring-2 ring-inset ring-sky-300/70"
          : "ring-0 ring-transparent"
      }`}
    >
      {/* ── Collapsed summary row ── */}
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
        aria-label={`${expanded ? "Collapse" : "Expand"} review for ${review.productName}`}
        className={`${GRID} cursor-pointer px-4 py-3.5 transition-colors hover:bg-white/[0.03] focus:outline-none ${
          expanded ? "bg-white/[0.03]" : ""
        }`}
      >
        {/* Chevron */}
        <span
          className={`flex h-7 w-7 items-center justify-center rounded text-lg text-mist transition-all select-none ${
            expanded ? "rotate-90 text-sand" : ""
          }`}
          style={{ lineHeight: 1 }}
        >
          ›
        </span>

        {/* Product name  */}
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p
              className="truncate text-sm font-light text-cream"
              title={review.productName}
            >
              {review.productName}
            </p>
          </div>
        </div>

        {/* Star rating */}
        <div className="flex items-center justify-center">
          <StarDisplay rating={review.rating} />
        </div>

        {/* Customer — hidden on small screens */}
        <div className="hidden md:block min-w-0">
          <p
            className="truncate text-sm font-light text-cream text-center"
            title={review.userName}
          >
            {review.userName}
          </p>
          <p
            className="truncate text-xs font-light text-mist/50 text-center"
            title={review.userEmail}
          >
            {review.userEmail}
          </p>
        </div>

        {/* Order No. pill — hidden on small screens */}
        <div className="hidden md:flex justify-start">
          <span className="inline-flex items-center rounded-lg border border-white/15 bg-white/[0.03] px-2.5 py-1 text-xs font-light font-mono text-cream whitespace-nowrap">
            {review.orderNo}
          </span>
        </div>

        {/* Delete */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleDeleteClick}
            aria-label={`Delete review for ${review.productName}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/5 text-red-400 transition-all hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300"
          >
            <svg
              aria-hidden="true"
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* ── Expanded panel ── */}
      {expanded && (
        <div className="border-t border-white/5 bg-ink/30 px-4 py-5 pl-11">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-8">
            {/* Left — review content */}
            <div className="pr-4 lg:pr-6">
              <p className="text-xs font-light text-mist/50 mb-3">
                {review.userName}
                {" · reviewed "}
                {formattedDate}
              </p>

              {review.title && (
                <p className="text-sm font-medium text-cream mb-2">
                  "{review.title}"
                </p>
              )}

              {review.description ? (
                <p className="text-sm font-light leading-relaxed text-mist/80 mb-4 max-w-xl">
                  {review.description}
                </p>
              ) : (
                <p className="text-sm font-light text-mist/30 italic mb-4">
                  No description provided.
                </p>
              )}

              {review.images && review.images.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  {review.images.map((src, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPreviewImage(src);
                      }}
                      className="group relative h-16 w-14 overflow-hidden rounded-lg border border-white/10 bg-stone/60 transition-all hover:border-sand/40 hover:scale-105 cursor-zoom-in"
                      aria-label={`Preview review image ${idx + 1}`}
                    >
                      <img
                        src={src}
                        alt={`Review photo ${idx + 1}`}
                        crossOrigin="anonymous"
                        className="h-full w-full object-cover transition-opacity group-hover:opacity-80"
                      />
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/30">
                        <svg
                          aria-hidden="true"
                          className="h-4 w-4 text-white drop-shadow"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={1.5}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M21 21l-4.35-4.35m2.1-5.4a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0zm0 0v-.916"
                          />
                        </svg>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Golden separator - vertical line */}
            <div className="relative">
              <div className="absolute left-0 top-0 bottom-0 w-px bg-gradient-to-b from-transparent via-amber-400/30 to-transparent" />

              <div className="pl-6 lg:pl-8">
                <p className="text-[0.6rem] uppercase tracking-[0.18em] text-mist/50 mb-3">
                  Review Details
                </p>
                <dl className="space-y-2.5 text-sm font-light">
                  <div className="flex items-center justify-between gap-4 py-1.5 border-b border-white/5">
                    <dt className="text-mist/60 shrink-0">Rating</dt>
                    <dd className="text-cream tabular-nums">
                      {review.rating} / 5
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4 py-1.5 border-b border-white/5">
                    <dt className="text-mist/60 shrink-0">Product</dt>
                    <dd>
                      <button
                        type="button"
                        onClick={handleProductClick}
                        className="text-sand hover:text-amber-300 transition-all text-right px-3 py-1 rounded-lg bg-white/5 border border-white/15 hover:bg-white/10 hover:border-amber-400/30 cursor-pointer"
                      >
                        Open →
                      </button>
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4 py-1.5 border-b border-white/5">
                    <dt className="text-mist/60 shrink-0">Customer</dt>
                    <dd>
                      <button
                        type="button"
                        onClick={handleUserClick}
                        className="text-sand hover:text-amber-300 transition-all text-right px-3 py-1 rounded-lg bg-white/5 border border-white/15 hover:bg-white/10 hover:border-amber-400/30 cursor-pointer"
                      >
                        Open →
                      </button>
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4 py-1.5 border-b border-white/5">
                    <dt className="text-mist/60 shrink-0">Order</dt>
                    <dd>
                      <button
                        type="button"
                        onClick={handleOrderClick}
                        className="text-sand hover:text-amber-300 transition-all text-right px-3 py-1 rounded-lg bg-white/5 border border-white/15 hover:bg-white/10 hover:border-amber-400/30 cursor-pointer"
                      >
                        {review.orderNo} →
                      </button>
                    </dd>
                  </div>

                  <div className="flex items-center justify-between gap-4 py-1.5">
                    <dt className="text-mist/60 shrink-0">Submitted</dt>
                    <dd className="text-cream text-right">{formattedDate}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}

export default function AdminReviews() {
  const navigate = useNavigate();
  const [reviews, setReviews] = useState([]);
  const [expanded, setExpanded] = useState(() => new Set());
  const [previewImage, setPreviewImage] = useState(null);
  const [sortConfig, setSortConfig] = useState({ key: null, direction: null });

  useEffect(() => {
    let active = true;
    fetchReviews()
      .then((data) => {
        if (!active) return;
        setReviews(data);
      })
      .catch((err) => {
        console.error("Failed to load reviews:", err);
      });
    return () => {
      active = false;
    };
  }, []);

  const [search, setSearch] = useQueryState("search", "");
  const [highlighted, setHighlighted] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const focused = useRef(null);

  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    reviewId: null,
    busy: false,
    error: null,
  });

  /* Deep-link: ?review=ID */
  useEffect(() => {
    const wanted = Number(searchParams.get("review"));
    if (!wanted || focused.current === wanted) return;
    if (!reviews.some((r) => r.id === wanted)) return;

    focused.current = wanted;
    setHighlighted(wanted);
    setExpanded((prev) => new Set(prev).add(wanted));
    setSearchParams({}, { replace: true });

    const frame = requestAnimationFrame(() =>
      document
        .getElementById(`review-${wanted}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
    return () => cancelAnimationFrame(frame);
  }, [reviews, searchParams, setSearchParams]);

  useEffect(() => {
    if (highlighted === null) return;
    const timer = setTimeout(() => setHighlighted(null), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [highlighted]);

  const totals = useMemo(() => {
    const count = reviews.length;
    const avg =
      count > 0
        ? (reviews.reduce((s, r) => s + r.rating, 0) / count).toFixed(1)
        : "—";
    const products = new Set(reviews.map((r) => r.productId)).size;
    return { count, avg, products };
  }, [reviews]);

  // Handle sorting
  const handleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key === key) {
        if (prev.direction === "asc") return { key, direction: "desc" };
        if (prev.direction === "desc") return { key: null, direction: null };
        return { key, direction: "asc" };
      }
      return { key, direction: "asc" };
    });
  };

  // Sort and filter reviews
  const sortedAndFiltered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const productIdFilter = searchParams.get("productId");

    // First filter
    let filtered = reviews.filter((r) => {
      const matchesSearch = productIdFilter
        ? String(r.productId) === String(productIdFilter)
        : !needle ||
          r.productName.toLowerCase().includes(needle) ||
          r.userName.toLowerCase().includes(needle) ||
          r.userEmail.toLowerCase().includes(needle) ||
          r.orderNo.toLowerCase().includes(needle);
      return matchesSearch;
    });

    // Then sort
    if (sortConfig.key) {
      filtered = [...filtered].sort((a, b) => {
        let aVal = a[sortConfig.key];
        let bVal = b[sortConfig.key];

        // Handle different types
        if (typeof aVal === "string") {
          aVal = aVal.toLowerCase();
          bVal = bVal.toLowerCase();
        }

        if (aVal < bVal) return sortConfig.direction === "asc" ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === "asc" ? 1 : -1;
        return 0;
      });
    }

    return filtered;
  }, [reviews, search, searchParams, sortConfig]);

  const toggle = (id) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });

  const handleDeleteRequest = (id) => {
    setConfirmState({ isOpen: true, reviewId: id, busy: false, error: null });
  };

  const handleConfirmDelete = async () => {
    const { reviewId } = confirmState;
    setConfirmState((prev) => ({ ...prev, busy: true, error: null }));

    try {
      await deleteReview(reviewId);
      toast.success("Review deleted successfully");
      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      setExpanded((prev) => {
        const next = new Set(prev);
        next.delete(reviewId);
        return next;
      });
      setConfirmState({
        isOpen: false,
        reviewId: null,
        busy: false,
        error: null,
      });
    } catch (error) {
      toast.error(error.message || "Failed to delete review");
      setConfirmState((prev) => ({
        ...prev,
        busy: false,
        error: error.message || "Failed to delete review",
      }));
    }
  };

  const handleDismissConfirm = () => {
    setConfirmState({
      isOpen: false,
      reviewId: null,
      busy: false,
      error: null,
    });
  };

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape" && previewImage) {
        setPreviewImage(null);
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [previewImage]);

  return (
    <AdminLayout
      title="Reviews"
      subtitle="All customer reviews across your catalogue."
    >
      {/* KPI cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Total Reviews"
          value={totals.count}
          hint="Submitted all-time"
          accent="#3987e5"
          icon={STAT_ICON.reviews}
        />
        <StatCard
          label="Average Rating"
          value={totals.avg}
          hint="Out of 5 stars"
          accent="#c98500"
          icon={STAT_ICON.rating}
        />
        <StatCard
          label="Products Reviewed"
          value={totals.products}
          hint="Unique products with reviews"
          accent="#199e70"
          icon={STAT_ICON.products}
          highlight={totals.products > 0}
        />
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-wrap items-center justify-end gap-4">
        <div className="relative">
          <label className="sr-only" htmlFor="reviews-search">
            Search reviews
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
            id="reviews-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product, user or order number"
            className="w-90 rounded-full border border-white/10 bg-white/[0.02] py-2 pl-11 pr-10 text-sm font-light text-cream placeholder-mist/50 transition-colors focus:border-sand/60 focus:outline-none [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-cancel-button]:appearance-none"
          />

          {/* Custom clear button - always visible when there's text */}
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-mist/50 hover:text-cream transition-colors cursor-pointer"
              aria-label="Clear search"
            >
              <svg
                aria-hidden="true"
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="mt-6 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
        {/* Header */}
        <div
          className={`${GRID} border-b border-white/10 bg-white/[0.03] px-4 py-3`}
        >
          <span />
          <HeadCell label="Product" />
          <HeadCell
            label="Rating"
            align="center"
            sortable={true}
            onSort={() => handleSort("rating")}
            sortDirection={
              sortConfig.key === "rating" ? sortConfig.direction : null
            }
          />
          <span className="hidden md:flex">
            <HeadCell label="Customer" align="center" />
          </span>
          <span className="hidden md:flex">
            <HeadCell label="Order No." align="left" />
          </span>
          <HeadCell label="Delete" align="center" />
        </div>

        {sortedAndFiltered.length === 0 ? (
          <div className="py-16 text-center">
            <svg
              aria-hidden="true"
              className="mx-auto mb-4 h-12 w-12 text-mist/20"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.562.562 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
              />
            </svg>
            <p className="text-sm font-light text-mist/70">
              {reviews.length === 0
                ? "No reviews yet."
                : "No reviews match that search."}
            </p>
          </div>
        ) : (
          <ul>
            {sortedAndFiltered.map((review) => (
              <ReviewRow
                key={review.id}
                review={review}
                expanded={expanded.has(review.id)}
                highlighted={highlighted === review.id}
                onToggle={() => toggle(review.id)}
                onDelete={handleDeleteRequest}
                onPreviewImage={setPreviewImage}
                navigate={navigate}
              />
            ))}
          </ul>
        )}
      </div>

      {/* Lightbox */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm cursor-zoom-out animate-fade-in"
        >
          <div className="relative group">
            <img
              src={previewImage}
              alt="Review image preview"
              crossOrigin="anonymous"
              className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl"
            />
            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              <div className="rounded-full bg-black/50 p-3 backdrop-blur-sm">
                <svg
                  aria-hidden="true"
                  className="h-8 w-8 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-4.35-4.35m2.1-5.4a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0zm0 0v-.916"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {confirmState.isOpen && (
        <ConfirmDialog
          title="Delete this review?"
          body="Are you sure you want to delete this review? This action cannot be undone."
          confirmLabel={confirmState.busy ? "Deleting…" : "Yes, delete review"}
          busy={confirmState.busy}
          error={confirmState.error}
          onConfirm={handleConfirmDelete}
          onDismiss={handleDismissConfirm}
        />
      )}
    </AdminLayout>
  );
}
