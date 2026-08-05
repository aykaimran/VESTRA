/**
 * Product Reviews section — embedded at the bottom of ProductDetail.
 * Shows rating distribution, average score, count, and individual review cards.
 * Handles ?review=ID query param to smooth-scroll to a specific review.
 */
import { useEffect, useRef, useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

import { API_URL } from "../config";

const AVATAR_GRADIENTS = [
  "from-amber-400/30 to-orange-500/20 text-amber-200",
  "from-sky-400/30 to-blue-500/20 text-sky-200",
  "from-emerald-400/30 to-teal-500/20 text-emerald-200",
  "from-violet-400/30 to-purple-500/20 text-violet-200",
  "from-rose-400/30 to-pink-500/20 text-rose-200",
];

function avatarGradient(name) {
  const idx =
    Array.from(name || "").reduce((sum, ch) => sum + ch.charCodeAt(0), 0) %
    AVATAR_GRADIENTS.length;
  return AVATAR_GRADIENTS[idx];
}

function formatRelativeTime(dateInput) {
  if (!dateInput) return "";
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return "";

  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 0) return "just now";

  const units = [
    { label: "year", secs: 31536000 },
    { label: "month", secs: 2592000 },
    { label: "week", secs: 604800 },
    { label: "day", secs: 86400 },
    { label: "hour", secs: 3600 },
    { label: "minute", secs: 60 },
  ];

  for (const unit of units) {
    const value = Math.floor(seconds / unit.secs);
    if (value >= 1) {
      return `${value} ${unit.label}${value > 1 ? "s" : ""} ago`;
    }
  }
  return "just now";
}

function StarFill({ rating, size = "sm" }) {
  const cls = size === "lg" ? "h-5 w-5" : "h-3.5 w-3.5";
  const fullStars = Math.floor(rating);
  const hasHalfStar = rating % 1 >= 0.5;

  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => {
        // Full star
        if (star <= fullStars) {
          return (
            <svg
              key={star}
              aria-hidden="true"
              className={`${cls} shrink-0 text-amber-400`}
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          );
        }

        // Half star
        if (hasHalfStar && star === fullStars + 1) {
          return (
            <div key={star} className="relative">
              <svg
                aria-hidden="true"
                className={`${cls} shrink-0 text-white/15`}
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ width: "50%" }}
              >
                <svg
                  aria-hidden="true"
                  className={`${cls} shrink-0 text-amber-400`}
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
              </div>
            </div>
          );
        }

        // Empty star
        return (
          <svg
            key={star}
            aria-hidden="true"
            className={`${cls} shrink-0 text-white/15`}
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        );
      })}
    </div>
  );
}

function ReviewCard({ review, highlighted, onPreviewImage }) {
  const initials = review.userName
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

  const formattedDate = review.createdAt
    ? new Date(review.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "";

  const relativeTime = formatRelativeTime(review.createdAt);
  const gradient = avatarGradient(review.userName);
  const extraImages =
    review.images && review.images.length > 4 ? review.images.length - 4 : 0;

  return (
    <div
      id={`review-card-${review.id}`}
      className={`scroll-mt-28 rounded-xl border p-5 transition-all duration-500 ${
        highlighted
          ? "border-sky-400/60 bg-sky-400/5 ring-1 ring-sky-400/40"
          : "border-white/10 bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.03]"
      }`}
    >
      <div className="flex items-start gap-3.5">
        {/* Avatar */}
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-xs font-medium ${gradient}`}
        >
          {initials}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <div className="min-w-0">
              <p className="truncate text-sm font-light text-cream">
                {review.userName}
              </p>
              <div className="mt-1 flex items-center gap-2">
                <StarFill rating={review.rating} />
                <span className="text-xs font-light tabular-nums text-mist/50">
                  {review.rating.toFixed(1)}
                </span>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <p className="text-[0.65rem] font-light text-mist/50">
                {formattedDate}
              </p>
              {relativeTime && (
                <p className="mt-0.5 text-[0.65rem] font-light text-mist/35">
                  {relativeTime}
                </p>
              )}
            </div>
          </div>

          {review.title && (
            <p className="mt-3 text-sm font-medium text-cream">
              {review.title}
            </p>
          )}

          {review.description && (
            <p className="mt-1.5 text-sm font-light leading-relaxed text-mist/80">
              {review.description}
            </p>
          )}

          {/* Images */}
          {review.images && review.images.length > 0 && (
            <div className="mt-3.5 flex flex-wrap gap-2">
              {review.images.slice(0, 4).map((src, idx) => {
                const isLastVisible = idx === 3 && extraImages > 0;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onPreviewImage(src)}
                    className="group relative h-16 w-16 overflow-hidden rounded-lg border border-white/10 bg-stone/60 transition-opacity hover:opacity-80 cursor-zoom-in"
                  >
                    <img
                      src={src}
                      alt={`Review photo ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    {isLastVisible && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-medium text-cream">
                        +{extraImages}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductReviews({
  productId,
  reviews = [],
  extraReviews = [],
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const highlightTimerRef = useRef(null);
  const [highlightedId, setHighlightedId] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  const baseReviews = useMemo(() => {
    return reviews || [];
  }, [reviews]);

  const allReviews = useMemo(() => {
    return [...extraReviews, ...baseReviews];
  }, [extraReviews, baseReviews]);

  const total = allReviews.length;

  const averageRating = useMemo(() => {
    if (total === 0) return 0;
    return allReviews.reduce((sum, r) => sum + r.rating, 0) / total;
  }, [allReviews, total]);

  useEffect(() => {
    const wanted = searchParams.get("review");
    if (!wanted) {
      return;
    }

    const target = allReviews.find((r) => String(r.id) === wanted);

    if (!target) {
      return;
    }

    setSearchParams({}, { replace: true });

    const highlightId = target.id;
    setHighlightedId(highlightId);

    const sectionEl = document.getElementById("product-reviews");
    if (sectionEl) {
      sectionEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    setTimeout(() => {
      const cardEl = document.getElementById(`review-card-${highlightId}`);
      if (cardEl) {
        cardEl.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 500);
  }, [searchParams, allReviews, setSearchParams]);

  // Handle the timeout to clear highlightedId
  useEffect(() => {
    if (highlightedId === null) return;
    const timer = setTimeout(() => {
      setHighlightedId(null);
    }, 3000);
    return () => clearTimeout(timer);
  }, [highlightedId]);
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
    <section
      id="product-reviews"
      aria-label="Customer Reviews"
      className="mt-10 border-t border-white/10 pt-8"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <h2 className="font-sans text-lg font-light tracking-tight text-cream">
            Customer Reviews
          </h2>
          {total > 0 && (
            <span className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-light text-mist/60">
              <StarFill rating={averageRating} />
              <span className="tabular-nums text-cream">
                {averageRating.toFixed(1)}
              </span>
            </span>
          )}
        </div>
        {total > 0 && (
          <span className="text-sm font-light text-mist/60 tabular-nums">
            {total} {total === 1 ? "review" : "reviews"}
          </span>
        )}
      </div>

      {total === 0 ? (
        <div className="rounded-xl border border-white/10 bg-white/[0.02] py-12 text-center">
          <svg
            aria-hidden="true"
            className="mx-auto mb-3 h-10 w-10 text-mist/20"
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
          <p className="text-sm font-light text-mist/60">No reviews yet.</p>
          <p className="mt-1 text-xs font-light text-mist/40">
            Be the first to share your thoughts!
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {allReviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              highlighted={
                highlightedId !== null &&
                String(highlightedId) === String(review.id)
              }
              onPreviewImage={setPreviewImage}
            />
          ))}
        </div>
      )}

      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm cursor-zoom-out animate-fade-in"
        >
          <img
            src={previewImage}
            alt="Preview"
            crossOrigin="anonymous"
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl transition-transform duration-200 transform scale-100 hover:scale-105"
          />
        </div>
      )}
    </section>
  );
}
