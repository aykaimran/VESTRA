/**
 * Admin Reviews page — /admin/reviews
 * Shows all customer reviews in a table. Clicking a row opens the ReviewDrawer.
 * Product name, order number, and user email deep-link to those admin pages.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import AdminLayout from "../../layouts/AdminLayout";
import StatCard from "./shared/StatCard";
import ReviewDrawer from "./ReviewDrawer";
import { useQueryState } from "../../utils/useQueryState";
import ConfirmDialog from "./shared/ConfirmDialog";
import { API_URL } from "../../config";
import { fetchReviews, deleteReview } from "../../api/reviews";

const HIGHLIGHT_MS = 3000;

const STAT_ICON = {
  reviews:
    "M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.562.562 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z",
  rating:
    "M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z",
  products:
    "M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9",
};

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

const RATING_TABS = [
  { key: "all", label: "All ratings" },
  { key: "5", value: 5 },
  { key: "4", value: 4 },
  { key: "3", value: 3 },
  { key: "2", value: 2 },
  { key: "1", value: 1 },
];

const GRID =
  "grid grid-cols-[minmax(0,2fr)_minmax(0,1.2fr)_minmax(0,1.6fr)_6rem_5rem] items-center gap-4";

function StarDisplay({ rating }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <StarIcon key={star} filled={star <= rating} />
      ))}
    </div>
  );
}

function HeadCell({ label, align = "left" }) {
  const alignClass =
    align === "center"
      ? "justify-center"
      : align === "right"
        ? "justify-end"
        : "justify-start";
  return (
    <span
      className={`flex items-center ${alignClass} text-[0.6rem] uppercase leading-none tracking-[0.15em] text-mist/60 h-full`}
    >
      {label}
    </span>
  );
}

function ReviewRow({ review, onOpen, onDelete, highlighted, navigate }) {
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
      <div
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onOpen();
          }
        }}
        aria-label={`View review for ${review.productName}`}
        className={`${GRID} group cursor-pointer px-4 py-3.5 transition-colors hover:bg-white/[0.04] focus:bg-white/[0.04] focus:outline-none`}
      >
        <div className="min-w-0">
          <button
            type="button"
            onClick={handleProductClick}
            className="truncate text-sm font-light text-cream text-left w-full transition-colors hover:text-sand"
            title={review.productName}
          >
            {review.productName}
          </button>
          {review.title && (
            <p
              className="mt-0.5 truncate text-xs font-light text-mist/50"
              title={review.title}
            >
              {review.title}
            </p>
          )}
        </div>

        <div className="min-w-0">
          <button
            type="button"
            onClick={handleOrderClick}
            className="truncate text-sm font-light font-mono text-cream text-left w-full transition-colors hover:text-sand"
            title={review.orderNo}
          >
            {review.orderNo}
          </button>
        </div>

        <div className="min-w-0">
          <p
            className="truncate text-sm font-light text-cream"
            title={review.userName}
          >
            {review.userName}
          </p>
          <button
            type="button"
            onClick={handleUserClick}
            className="truncate text-xs font-light text-mist/50 hover:text-sand transition-colors text-left w-full mt-0.5"
            title={review.userEmail}
          >
            {review.userEmail}
          </button>
        </div>

        <div className="flex justify-center">
          <StarDisplay rating={review.rating} />
        </div>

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
    </li>
  );
}

export default function AdminReviews() {
  const navigate = useNavigate();
  const [reviews, setReviews] = useState([]);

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
  const [ratingTab, setRatingTab] = useQueryState("rating", "all");
  const [viewing, setViewing] = useState(null);
  const [highlighted, setHighlighted] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const focused = useRef(null);

  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    reviewId: null,
    busy: false,
    error: null,
  });

  useEffect(() => {
    const wanted = Number(searchParams.get("review"));
    if (!wanted || focused.current === wanted) return;
    if (!reviews.some((r) => r.id === wanted)) return;

    focused.current = wanted;
    setHighlighted(wanted);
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

  const shown = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const productIdFilter = searchParams.get("productId");

    return reviews.filter((r) => {
      const matchesRating =
        ratingTab === "all" || r.rating === Number(ratingTab);
      const matchesSearch = productIdFilter
        ? String(r.productId) === String(productIdFilter)
        : !needle ||
          r.productName.toLowerCase().includes(needle) ||
          r.userName.toLowerCase().includes(needle) ||
          r.userEmail.toLowerCase().includes(needle) ||
          r.orderNo.toLowerCase().includes(needle);
      return matchesRating && matchesSearch;
    });
  }, [reviews, search, ratingTab, searchParams]);

  const handleDeleteRequest = (id) => {
    setConfirmState({
      isOpen: true,
      reviewId: id,
      busy: false,
      error: null,
    });
  };

  const handleConfirmDelete = async () => {
    const { reviewId } = confirmState;
    setConfirmState((prev) => ({ ...prev, busy: true, error: null }));

    try {
      await deleteReview(reviewId);

      setReviews((prev) => {
        const next = prev.filter((r) => r.id !== reviewId);
        try {
          const stored = localStorage.getItem("local_reviews");
          if (stored) {
            const parsed = JSON.parse(stored);
            const filtered = parsed.filter((r) => r.id !== reviewId);
            localStorage.setItem("local_reviews", JSON.stringify(filtered));
          }
        } catch (e) {
          console.error(e);
        }
        return next;
      });

      if (viewing === reviewId) setViewing(null);

      setConfirmState({
        isOpen: false,
        reviewId: null,
        busy: false,
        error: null,
      });
    } catch (error) {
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

  const viewingReview = viewing ? reviews.find((r) => r.id === viewing) : null;

  return (
    <AdminLayout
      title="Reviews"
      subtitle="All customer reviews across your catalogue."
    >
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
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {RATING_TABS.map((entry) => {
            const isActive = entry.key === ratingTab;
            const count =
              entry.key === "all"
                ? reviews.length
                : reviews.filter((r) => r.rating === entry.value).length;
            return (
              <button
                key={entry.key}
                type="button"
                onClick={() => setRatingTab(entry.key)}
                aria-pressed={isActive}
                className={`flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-light transition-colors ${
                  isActive
                    ? "border-white/25 bg-white/[0.06] text-cream"
                    : "border-white/10 bg-white/[0.02] text-mist hover:border-white/20 hover:text-cream"
                }`}
              >
                {entry.key === "all" ? (
                  entry.label
                ) : (
                  <span className="flex items-center gap-1">
                    <StarIcon filled />
                    {entry.value}
                  </span>
                )}
                <span className="tabular-nums text-mist/50">{count}</span>
              </button>
            );
          })}
        </div>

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
            placeholder="Product, user or order…"
            className="w-64 rounded-full border border-white/10 bg-white/[0.02] py-2 pl-11 pr-4 text-sm font-light text-cream placeholder-mist/50 transition-colors focus:border-sand/60 focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
        <div
          className={`${GRID} border-b border-white/10 bg-white/[0.03] px-4 py-2.5`}
        >
          <HeadCell label="Product / Review" />
          <HeadCell label="Order No." />
          <HeadCell label="Customer" />
          <HeadCell label="Rating" align="center" />
          <HeadCell label="Delete" align="center" />
        </div>

        {shown.length === 0 ? (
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
                : "No reviews match that filter."}
            </p>
          </div>
        ) : (
          <ul>
            {shown.map((review) => (
              <ReviewRow
                key={review.id}
                review={review}
                highlighted={highlighted === review.id}
                onOpen={() => setViewing(review.id)}
                onDelete={handleDeleteRequest}
                navigate={navigate}
              />
            ))}
          </ul>
        )}
      </div>

      {viewingReview && (
        <ReviewDrawer
          key={viewingReview.id}
          review={viewingReview}
          onDismiss={() => setViewing(null)}
        />
      )}

      {confirmState.isOpen && (
        <ConfirmDialog
          title="Delete this review?"
          body={`Are you sure you want to delete this review? This action cannot be undone.`}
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
