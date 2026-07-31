/**
 * Product Reviews section — embedded at the bottom of ProductDetail.
 * Shows rating distribution, average score, count, and individual review cards.
 * Handles ?review=ID query param to smooth-scroll to a specific review.
 */
import { useEffect, useRef, useState, useMemo } from "react";
import { useSearchParams } from "react-router-dom";

import { API_URL } from "../config";

function StarFill({ rating, size = "sm" }) {
  const cls = size === "lg" ? "h-5 w-5" : "h-4 w-4";
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg
          key={s}
          aria-hidden="true"
          className={`${cls} shrink-0 ${s <= rating ? "text-amber-400" : "text-white/15"}`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

function RatingBar({ star, count, total }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2">
      <span className="w-3 shrink-0 text-right text-[0.65rem] font-light text-mist/60">
        {star}
      </span>
      <svg
        aria-hidden="true"
        className="h-3 w-3 shrink-0 text-amber-400"
        viewBox="0 0 20 20"
        fill="currentColor"
      >
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
      <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full bg-amber-400 transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-6 shrink-0 text-right text-[0.65rem] font-light tabular-nums text-mist/50">
        {count}
      </span>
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

  return (
    <div
      id={`review-card-${review.id}`}
      className={`scroll-mt-28 rounded-xl border p-4 transition-all duration-500 ${
        highlighted
          ? "border-sky-400/60 bg-sky-400/5 ring-1 ring-sky-400/40"
          : "border-white/10 bg-white/[0.02]"
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sand/20 text-xs font-medium text-sand">
          {initials}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-sm font-light text-cream">{review.userName}</p>
            <p className="text-[0.65rem] font-light text-mist/50">
              {formattedDate}
            </p>
          </div>
          <StarFill rating={review.rating} />

          {review.title && (
            <p className="mt-2 text-sm font-medium text-cream">
              {review.title}
            </p>
          )}

          {review.description && (
            <p className="mt-1.5 text-sm font-light leading-relaxed text-mist">
              {review.description}
            </p>
          )}

          {/* Images */}
          {review.images && review.images.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {review.images.map((src, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onPreviewImage(src)}
                  className="h-16 w-16 overflow-hidden rounded-lg border border-white/10 bg-stone/60 transition-opacity hover:opacity-80 cursor-zoom-in"
                >
                  <img
                    src={src}
                    alt={`Review photo ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─── Main component ──────────────────────────────────────────────────────── */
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
    const list = reviews || [];
    try {
      const stored = localStorage.getItem("local_reviews");
      if (stored) {
        const allStored = JSON.parse(stored);
        const filtered = allStored.filter((r) => {
          const isSameProduct = String(r.productId) === String(productId);
          const alreadyInList = list.some(
            (item) => String(item.id) === String(r.id),
          );
          const isPlaceholderUser = r.userName === "Ayesha Khan";
          return isSameProduct && !alreadyInList && !isPlaceholderUser;
        });
        return [...filtered, ...list];
      }
    } catch (e) {
      console.error(e);
    }
    return list;
  }, [productId, reviews]);

  // Merge in any reviews submitted in this session
  const allReviews = useMemo(() => {
    return [...extraReviews, ...baseReviews];
  }, [extraReviews, baseReviews]);

  // Rating distribution
  const total = allReviews.length;
  const avg =
    total > 0
      ? (allReviews.reduce((s, r) => s + r.rating, 0) / total).toFixed(1)
      : null;
  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: allReviews.filter((r) => r.rating === star).length,
  }));

  useEffect(() => {
    const wanted = searchParams.get("review");
    if (!wanted) {
      return;
    }

    const target = allReviews.find((r) => String(r.id) === wanted);

    // If review not found yet (e.g. still loading or rendering), wait for the next run
    if (!target) {
      return;
    }

    // Remove the query param from URL now that we found and will highlight it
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

  return (
    <section
      id="product-reviews"
      aria-label="Customer Reviews"
      className="mt-10 border-t border-white/10 pt-8"
    >
      <h2 className="font-sans text-lg font-light tracking-tight text-cream mb-6">
        Customer Reviews
        {total > 0 && (
          <span className="ml-2 text-sm font-light text-mist/60 tabular-nums">
            ({total})
          </span>
        )}
      </h2>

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
        <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
          {/* Rating summary */}
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-5 h-fit">
            <div className="flex flex-col items-center text-center mb-5">
              <p className="text-4xl font-light tabular-nums text-cream">
                {avg}
              </p>
              <div className="mt-1.5">
                <StarFill rating={Math.round(Number(avg))} size="lg" />
              </div>
              <p className="mt-1.5 text-xs font-light text-mist/60 tabular-nums">
                {total} {total === 1 ? "review" : "reviews"}
              </p>
            </div>

            <div className="space-y-2">
              {distribution.map(({ star, count }) => (
                <RatingBar key={star} star={star} count={count} total={total} />
              ))}
            </div>
          </div>

          {/* Reviews list */}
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
