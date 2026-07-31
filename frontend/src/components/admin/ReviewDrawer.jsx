/**
 * Side drawer that shows the full details of a single review.
 * Opened when an admin clicks a review row in AdminReviews.
 */
import { useEffect, useState } from "react";

function StarDisplay({ rating, size = "md" }) {
  const sizeClass = size === "lg" ? "h-5 w-5" : "h-4 w-4";
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          aria-hidden="true"
          className={`${sizeClass} shrink-0 ${star <= rating ? "text-amber-400" : "text-white/15"}`}
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

export default function ReviewDrawer({ review, onDismiss }) {
  const [isClosing, setIsClosing] = useState(false);
  const [lightbox, setLightbox] = useState(null);

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(onDismiss, 280);
  };

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        if (lightbox) setLightbox(null);
        else handleClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

  const formattedDate = review.createdAt
    ? new Date(review.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "—";

  return (
    <>
      <div
        onClick={handleClose}
        className={`fixed inset-0 z-[60] flex justify-end ${
          isClosing ? "backdrop-out" : "backdrop-in"
        }`}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-drawer-title"
          onClick={(e) => e.stopPropagation()}
          className={`${
            isClosing ? "drawer-out" : "drawer-in"
          } flex h-full w-full max-w-lg flex-col overflow-hidden border-l border-white/10 bg-gradient-to-b from-stone to-ink shadow-2xl shadow-ink/50`}
        >
          {/* Header */}
          <header className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-8 py-6">
            <div className="min-w-0 flex-1">
              <p className="text-[0.6rem] uppercase tracking-[0.18em] text-mist/50 mb-1">
                Review
              </p>
              <h2
                id="review-drawer-title"
                className="text-xl font-light text-cream truncate"
              >
                {review.productName}
              </h2>
              <div className="mt-2 flex items-center gap-3">
                <StarDisplay rating={review.rating} />
                <span className="text-xs font-light text-mist/60 tabular-nums">
                  {review.rating} / 5
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close review drawer"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 text-mist transition-colors hover:border-white/25 hover:bg-white/5 hover:text-cream"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                className="h-4 w-4"
              >
                <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </header>

          {/* Scrollable body */}
          <div className="min-h-0 flex-1 overflow-y-auto px-8 py-6 space-y-6">
            {/* Meta */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
                <p className="text-[0.6rem] uppercase tracking-[0.15em] text-mist/60 mb-1">
                  Order
                </p>
                <p className="text-sm font-light font-mono text-cream">
                  {review.orderNo}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
                <p className="text-[0.6rem] uppercase tracking-[0.15em] text-mist/60 mb-1">
                  Date
                </p>
                <p className="text-sm font-light text-cream">{formattedDate}</p>
              </div>
            </div>

            {/* Reviewer */}
            <div className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3">
              <p className="text-[0.6rem] uppercase tracking-[0.15em] text-mist/60 mb-1">
                Reviewer
              </p>
              <p className="text-sm font-light text-cream">{review.userName}</p>
              <p className="text-xs font-light text-mist/50">
                {review.userEmail}
              </p>
            </div>

            {/* Review content */}
            {review.title && (
              <div>
                <p className="text-[0.6rem] uppercase tracking-[0.15em] text-mist/60 mb-1.5">
                  Title
                </p>
                <p className="text-sm font-medium text-cream">{review.title}</p>
              </div>
            )}

            {review.description ? (
              <div>
                <p className="text-[0.6rem] uppercase tracking-[0.15em] text-mist/60 mb-1.5">
                  Description
                </p>
                <p className="text-sm font-light leading-relaxed text-mist">
                  {review.description}
                </p>
              </div>
            ) : (
              <div>
                <p className="text-[0.6rem] uppercase tracking-[0.15em] text-mist/60 mb-1.5">
                  Description
                </p>
                <p className="text-sm font-light text-mist/40 italic">
                  No description provided.
                </p>
              </div>
            )}

            {/* Images */}
            {review.images && review.images.length > 0 && (
              <div>
                <p className="text-[0.6rem] uppercase tracking-[0.15em] text-mist/60 mb-2">
                  Images ({review.images.length})
                </p>
                <div className="flex flex-wrap gap-3">
                  {review.images.map((src, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setLightbox(src)}
                      className="h-20 w-20 overflow-hidden rounded-lg border border-white/15 bg-stone/60 transition-opacity hover:opacity-80"
                    >
                      <img
                        src={src}
                        alt={`Review image ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(!review.images || review.images.length === 0) && (
              <div className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-center">
                <p className="text-xs font-light text-mist/40">
                  No images attached
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <footer className="flex shrink-0 justify-end border-t border-white/10 bg-ink/40 px-8 py-5">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-white/15 px-6 py-2.5 text-sm font-medium text-mist transition-all hover:border-cream/40 hover:bg-white/5 hover:text-cream"
            >
              Close
            </button>
          </footer>
        </div>
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm cursor-zoom-out animate-fade-in"
        >
          <img
            src={lightbox}
            alt="Review image preview"
            crossOrigin="anonymous"
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl transition-transform duration-200 transform scale-100 hover:scale-105"
          />
        </div>
      )}
    </>
  );
}
