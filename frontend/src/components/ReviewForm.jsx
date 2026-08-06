/**
 * Customer review form modal, opened from the Orders page.
 * Lets the user pick a product from their order, give a 1–5 star rating,
 * an optional title, optional description, and up to 3 images.
 */
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
import { createReview } from "../api/reviews";
import { useAuth } from "../context/AuthContext";

const MAX_IMAGES = 3;
const MAX_TITLE_LENGTH = 60;
const MAX_DESCRIPTION_LENGTH = 700;

function StarRatingInput({ value, onChange }) {
  const [hover, setHover] = useState(0);

  return (
    <div
      className="flex items-center gap-1.5"
      role="group"
      aria-label="Star rating"
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= (hover || value);
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            onMouseEnter={() => setHover(star)}
            onMouseLeave={() => setHover(0)}
            aria-label={`${star} star${star !== 1 ? "s" : ""}`}
            aria-pressed={star === value}
            className="transition-transform hover:scale-110 focus:outline-none focus-visible:ring-1 focus-visible:ring-sand rounded"
          >
            <svg
              aria-hidden="true"
              className={`h-8 w-8 transition-colors ${
                filled ? "text-amber-400" : "text-white/20"
              }`}
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          </button>
        );
      })}
      {value > 0 && (
        <span className="ml-2 text-sm font-light text-mist/70">
          {["", "Poor", "Fair", "Good", "Very Good", "Excellent"][value]}
        </span>
      )}
    </div>
  );
}

const LABEL =
  "mb-1.5 block text-[0.65rem] uppercase tracking-[0.15em] text-mist/70";
const INPUT =
  "w-full rounded-lg border border-white/10 bg-stone/80 px-3 py-2.5 text-sm font-light text-cream placeholder-mist/40 transition-colors focus:border-sand/50 focus:outline-none";

function CharCounter({ current, max }) {
  const isNearLimit = current > max * 0.85;
  const isOverLimit = current > max;

  return (
    <span
      className={`text-xs tabular-nums transition-colors ${
        isOverLimit
          ? "text-red-400"
          : isNearLimit
            ? "text-amber-400"
            : "text-mist/40"
      }`}
    >
      {current}/{max}
    </span>
  );
}

export default function ReviewForm({ order, onDismiss, onSubmit }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isClosing, setIsClosing] = useState(false);
  const [productId, setProductId] = useState("");
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  const products = order?.items
    ? order.items.reduce((acc, item) => {
        if (!acc.find((p) => p.id === item.productId)) {
          acc.push({
            id: item.productId,
            name: item.name,
            isReviewed: item.isReviewed,
          });
        }
        return acc;
      }, [])
    : [];

  // Get the selected product
  const selectedProduct = products.find((p) => String(p.id) === productId);
  const isSelectedReviewed = selectedProduct?.isReviewed || false;

  useEffect(() => {
    if (products.length > 0 && !productId) {
      const notReviewed = products.find((p) => !p.isReviewed);
      if (notReviewed) {
        setProductId(String(notReviewed.id));
      } else {
        setProductId(String(products[0].id));
      }
    }
  }, [products, productId]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(onDismiss, 280);
  };

  const handleImageChange = (e) => {
    const files = Array.from(e.target.files || []);
    const remaining = MAX_IMAGES - images.length;
    const toAdd = files.slice(0, remaining).map((file) => ({
      file,
      preview: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...toAdd]);
    e.target.value = "";
  };

  const removeImage = (idx) => {
    setImages((prev) => {
      const next = [...prev];
      URL.revokeObjectURL(next[idx].preview);
      next.splice(idx, 1);
      return next;
    });
  };

  const validate = () => {
    const errs = {};
    if (!productId) errs.productId = "Please select a product.";
    if (rating === 0) errs.rating = "Please select a star rating.";
    if (title.length > MAX_TITLE_LENGTH) {
      errs.title = `Title must be ${MAX_TITLE_LENGTH} characters or less.`;
    }
    if (description.length > MAX_DESCRIPTION_LENGTH) {
      errs.description = `Description must be ${MAX_DESCRIPTION_LENGTH} characters or less.`;
    }
    return errs;
  };

  const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = (error) => reject(error);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    if (isSelectedReviewed) {
      toast.error("You have already reviewed this product.");
      return;
    }

    setSubmitting(true);

    let base64Images = [];
    try {
      base64Images = await Promise.all(
        images.map((img) => fileToBase64(img.file)),
      );
    } catch (err) {
      console.error("Error converting images:", err);
    }

    let reviewId = Date.now();
    try {
      const formData = new FormData();
      formData.append("productId", Number(productId));
      formData.append("orderId", order.id);
      formData.append("rating", rating);
      formData.append("title", title.trim());
      formData.append("description", description.trim());
      images.forEach((img) => {
        formData.append("images", img.file);
      });

      const res = await createReview(formData);
      if (res && res.reviewId) {
        reviewId = res.reviewId;
      }
    } catch (err) {
      toast.error(err.message || "Failed to submit review to server.");
      setSubmitting(false);
      return;
    }

    const selectedProduct = products.find((p) => String(p.id) === productId);

    const newReview = {
      id: reviewId,
      productId: Number(productId),
      productName: selectedProduct?.name ?? "",
      orderId: order.id,
      orderNo: order.orderNo,
      userName:
        user?.name ||
        user?.Name ||
        order.customerName ||
        order.name ||
        "Anonymous",
      userEmail: user?.email || user?.Email || order.customerEmail || "",
      rating,
      title: title.trim(),
      description: description.trim(),
      images: base64Images,
      createdAt: new Date().toISOString(),
    };

    onSubmit?.(newReview);

    setSubmitting(false);

    toast.success(
      <div>
        <p className="font-medium text-sm">Review submitted!</p>
        <Link
          to={`/products/${productId}?review=${reviewId}`}
          className="mt-1 inline-block text-xs text-sand underline underline-offset-4 transition-colors hover:text-cream"
        >
          Read Review →
        </Link>
      </div>,
      { autoClose: 6000 },
    );

    setTimeout(() => {
      onDismiss();
    }, 300);
  };

  const allReviewed =
    products.length > 0 && products.every((p) => p.isReviewed);
  const hasProducts = products.length > 0;
  const hasReviewedProducts = products.some((p) => p.isReviewed);

  return (
    <div
      onClick={handleClose}
      className={`fixed inset-0 z-[60] flex items-end justify-center sm:items-center p-4 ${
        isClosing ? "backdrop-out" : "backdrop-in"
      }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-form-title"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-4xl rounded-2xl border border-white/10 bg-gradient-to-b from-stone to-ink shadow-2xl shadow-ink/60 flex flex-col max-h-[90vh] ${
          isClosing ? "drawer-out" : "drawer-in"
        }`}
        style={{
          backgroundColor: "rgba(0, 0, 0, 0.6)",
          backdropFilter: "blur(8px)",
          WebkitBackdropFilter: "blur(8px)",
        }}
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 px-8 py-5">
          <div>
            <h2
              id="review-form-title"
              className="text-lg font-light text-cream"
            >
              Write a Review
            </h2>
            <p className="mt-0.5 text-xs font-light text-mist/60">
              Order #{order?.orderNo}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close review form"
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

        <form
          onSubmit={handleSubmit}
          className="min-h-0 flex-1 overflow-y-auto px-8 py-6 space-y-5"
          noValidate
        >
          {/* Product selector */}
          <div>
            <label className={LABEL} htmlFor="review-product">
              Product <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <select
                id="review-product"
                value={productId}
                onChange={(e) => {
                  setProductId(e.target.value);
                  setErrors((prev) => ({ ...prev, productId: "" }));
                }}
                className={`${INPUT} cursor-pointer appearance-none pr-10`}
              >
                <option value="" disabled className="bg-stone text-cream">
                  Select a product…
                </option>
                {products.map((p) => (
                  <option
                    key={p.id}
                    value={String(p.id)}
                    className={`bg-stone text-cream ${
                      p.isReviewed ? "text-amber-400/70" : ""
                    }`}
                  >
                    {p.name} {p.isReviewed ? "(Reviewed)" : ""}
                  </option>
                ))}
              </select>

              {/* Chevron Icon */}
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
                <svg
                  aria-hidden="true"
                  className="h-5 w-5 text-mist/50 transition-transform"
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
              </div>
            </div>

            {hasProducts && (
              <div className="mt-2 space-y-2">
                {allReviewed && (
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-400">
                    <svg
                      className="h-4 w-4 shrink-0"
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
                    <span>You have reviewed all products in this order!</span>
                  </div>
                )}

                {!allReviewed && hasReviewedProducts && (
                  <div className="text-xs text-mist/50">
                    {products.filter((p) => p.isReviewed).length} of{" "}
                    {products.length} products reviewed
                  </div>
                )}
              </div>
            )}

            {errors.productId && (
              <p className="mt-1 text-xs text-red-400">{errors.productId}</p>
            )}
          </div>

          {/* Form fields - hidden only when selected product is reviewed */}
          {isSelectedReviewed ? (
            <div className="rounded-lg border border-white/10 bg-white/[0.02] p-6 text-center">
              <p className="text-sm text-mist/70">
                This product has already been reviewed.
              </p>
              <p className="text-xs text-mist/50 mt-1">
                Select a different product from the dropdown above.
              </p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {/* Left Column: Star Rating, Title & Images */}
              <div className="flex flex-col space-y-5">
                {/* Star rating */}
                <div>
                  <span className={LABEL}>
                    Rating <span className="text-red-400">*</span>
                  </span>
                  <div className="flex h-[42px] items-center">
                    <StarRatingInput
                      value={rating}
                      onChange={(v) => {
                        setRating(v);
                        setErrors((prev) => ({ ...prev, rating: "" }));
                      }}
                    />
                  </div>
                  {errors.rating && (
                    <p className="mt-1 text-xs text-red-400">{errors.rating}</p>
                  )}
                </div>

                {/* Title with character counter */}
                <div>
                  <div className="flex items-center justify-between">
                    <label className={LABEL} htmlFor="review-title">
                      Title{" "}
                      <span className="text-mist/40 normal-case tracking-normal">
                        (optional)
                      </span>
                    </label>
                    <CharCounter
                      current={title.length}
                      max={MAX_TITLE_LENGTH}
                    />
                  </div>
                  <input
                    id="review-title"
                    type="text"
                    value={title}
                    onChange={(e) => {
                      const val = e.target.value.slice(0, MAX_TITLE_LENGTH);
                      setTitle(val);
                      if (errors.title) {
                        setErrors((prev) => ({ ...prev, title: "" }));
                      }
                    }}
                    placeholder="Summarise your experience…"
                    maxLength={MAX_TITLE_LENGTH}
                    className={INPUT}
                  />
                  {errors.title && (
                    <p className="mt-1 text-xs text-red-400">{errors.title}</p>
                  )}
                </div>

                {/* Images - Now under Title */}
                <div>
                  <span className={LABEL}>
                    Photos{" "}
                    <span className="text-mist/40 normal-case tracking-normal">
                      (optional · max {MAX_IMAGES})
                    </span>
                  </span>

                  <div className="flex flex-wrap gap-3 mt-1">
                    {images.map((img, idx) => (
                      <div key={idx} className="relative">
                        <div className="h-16 w-16 overflow-hidden rounded-lg border border-white/15 bg-stone/60">
                          <img
                            src={img.preview}
                            alt={`Preview ${idx + 1}`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeImage(idx)}
                          aria-label={`Remove image ${idx + 1}`}
                          className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-white/15 bg-ink text-mist transition-colors hover:bg-red-500/20 hover:text-red-400"
                        >
                          <svg
                            aria-hidden="true"
                            className="h-3 w-3"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </div>
                    ))}

                    {images.length < MAX_IMAGES && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="flex h-16 w-16 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-white/20 bg-white/[0.02] text-mist/50 transition-colors hover:border-white/35 hover:bg-white/[0.04] hover:text-mist"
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
                            d="M12 4.5v15m7.5-7.5h-15"
                          />
                        </svg>
                        <span className="text-[0.55rem] uppercase tracking-wider">
                          Add
                        </span>
                      </button>
                    )}
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="sr-only"
                    onChange={handleImageChange}
                  />
                </div>
              </div>

              {/* Right Column: Description - Full Height */}
              <div className="flex flex-col">
                <div className="flex flex-1 flex-col">
                  <div className="flex items-center justify-between">
                    <label className={LABEL} htmlFor="review-description">
                      Description{" "}
                      <span className="text-mist/40 normal-case tracking-normal">
                        (optional)
                      </span>
                    </label>
                    <CharCounter
                      current={description.length}
                      max={MAX_DESCRIPTION_LENGTH}
                    />
                  </div>
                  <textarea
                    id="review-description"
                    value={description}
                    onChange={(e) => {
                      const val = e.target.value.slice(
                        0,
                        MAX_DESCRIPTION_LENGTH,
                      );
                      setDescription(val);
                      if (errors.description) {
                        setErrors((prev) => ({ ...prev, description: "" }));
                      }
                    }}
                    placeholder="Tell others what you thought about the product…"
                    rows={6}
                    maxLength={MAX_DESCRIPTION_LENGTH}
                    className={`${INPUT} resize-none flex-1 min-h-[180px]`}
                  />
                  {errors.description && (
                    <p className="mt-1 text-xs text-red-400">
                      {errors.description}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </form>

        {/* Footer */}
        <footer className="flex shrink-0 items-center justify-end gap-3 border-t border-white/10 bg-ink/40 px-8 py-4">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-xl border border-white/15 px-5 py-2.5 text-sm font-light text-mist transition-all hover:border-cream/40 hover:bg-white/5 hover:text-cream"
          >
            Cancel
          </button>
          <button
            type="submit"
            onClick={handleSubmit}
            disabled={submitting || isSelectedReviewed || allReviewed}
            className={`rounded-xl px-6 py-2.5 text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-40 ${
              isSelectedReviewed || allReviewed
                ? "bg-mist/20 text-mist/50 cursor-not-allowed"
                : "bg-cream text-ink hover:bg-sand"
            }`}
          >
            {submitting ? "Submitting…" : "Submit Review"}
          </button>
        </footer>
      </div>
    </div>
  );
}
