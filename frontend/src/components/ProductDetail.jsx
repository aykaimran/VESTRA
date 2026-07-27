/**
 * A single product, at /products/:id — gallery, variant selector and details.
 * Variants drive the page: add to cart adds the selected variant, not the product.
 */

import { useEffect, useLayoutEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Heart,
  ChevronLeft,
  ChevronRight,
  Scissors,
  Shirt,
  PenLine,
  Feather,
} from "lucide-react";
import { getProduct } from "../api/products";
import { useCart } from "../context/CartContext";
import { toast } from "react-toastify";
import { formatPrice } from "../utils/format";
import { useScrollMemory } from "../utils/useScrollMemory";

const LOW_STOCK_THRESHOLD = 5;
const defaultVariantId = (variants = []) =>
  (variants.find((variant) => variant.stock > 0) ?? variants[0])?.id ?? null;

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"];

const sizeRank = (size) => {
  const index = SIZE_ORDER.indexOf(size.trim().toUpperCase());
  return index === -1 ? SIZE_ORDER.length : index;
};

const SWATCH_HEX = {
  ivory: "#F4EFE4",
  sand: "#C9AE8C",
  slate: "#7C8EA6",
  white: "#FFFFFF",
  black: "#1A1A1A",
  navy: "#1F2A44",
  maroon: "#5C2A2A",
  beige: "#D9C9AE",
  grey: "#9A9A9A",
  gray: "#9A9A9A",
  green: "#4B6350",
  blue: "#3E5C76",
  pink: "#D9AFAF",
};
const swatchColour = (colour = "") =>
  SWATCH_HEX[colour.trim().toLowerCase()] ?? "#A8A29A";

const TAG_ICONS = {
  muslin: Shirt,
  unstitched: PenLine,
  floral: Feather,
  cotton: Shirt,
  silk: Shirt,
  premium: Feather,
  trending: Feather,
  arrival: Feather,
  luxe: Feather,
  limited: Feather,
  summer: Feather,
};

const getTagIcon = (label = "") => {
  const clean = label.trim().toLowerCase();
  for (const [key, icon] of Object.entries(TAG_ICONS)) {
    if (clean.includes(key)) return icon;
  }
  return Shirt;
};

function PageSkeleton() {
  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:gap-8">
      <div className="mx-auto aspect-[3/4] w-full max-w-xs rounded-xl border border-white/10 bg-stone/60" />
      <div className="space-y-2.5 pt-1">
        <div className="h-2 w-1/4 rounded bg-stone/80" />
        <div className="h-5 w-3/4 rounded bg-stone/80" />
        <div className="h-3 w-1/3 rounded bg-stone/80" />
        <div className="h-12 w-full rounded bg-stone/80" />
        <div className="h-8 w-1/2 rounded bg-stone/80" />
      </div>
    </div>
  );
}

export default function ProductDetail() {
  const { id } = useParams();
  const { addItem, items, removeItem } = useCart();
  const [product, setProduct] = useState(null);
  const [status, setStatus] = useState({ loading: true, error: "" });
  const [variantId, setVariantId] = useState(null);
  const [imageIndex, setImageIndex] = useState(0);

  useScrollMemory(!status.loading);
  useLayoutEffect(() => {
    const { documentElement: html, body } = document;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyOverflow = body.style.overflow;
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
    };
  }, []);

  useEffect(() => {
    let ignore = false;
    setStatus({ loading: true, error: "" });

    getProduct(id)
      .then((data) => {
        if (ignore) return;
        setProduct(data);
        setVariantId(defaultVariantId(data.variants));
        setImageIndex(0);
        setStatus({ loading: false, error: "" });
      })
      .catch((err) => {
        if (ignore) return;
        setStatus({ loading: false, error: err.message });
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  const variants = product?.variants ?? [];
  const selected = variants.find((variant) => variant.id === variantId) ?? null;
  const colours = [
    ...new Set(variants.map((variant) => variant.colour).filter(Boolean)),
  ];
  const sizes = [
    ...new Set(variants.map((variant) => variant.size).filter(Boolean)),
  ].sort((a, b) => sizeRank(a) - sizeRank(b));

  const variantFor = (colour, size) =>
    variants.find(
      (variant) => variant.colour === colour && variant.size === size,
    );

  const chooseVariant = (variant) => {
    if (!variant) return;
    setVariantId(variant.id);
    setImageIndex(0);
  };

  const selectColour = (colour) =>
    chooseVariant(
      variantFor(colour, selected?.size) ??
        variants.find((variant) => variant.colour === colour),
    );

  const images = selected?.images ?? [];
  const activeImage = images[imageIndex] ?? null;
  const soldOut = selected ? selected.stock <= 0 : true;
  const inCart =
    items.find((line) => line.variantId === selected?.id)?.quantity ?? 0;
  const maxedOut = Boolean(selected) && !soldOut && inCart >= selected.stock;

  useEffect(() => {
    images.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [images]);

  const showNextImage = () => {
    if (images.length <= 1) return;
    setImageIndex((imageIndex + 1) % images.length);
  };

  const showPrevImage = () => {
    if (images.length <= 1) return;
    setImageIndex((imageIndex - 1 + images.length) % images.length);
  };
  const handleAddToCart = () => {
    if (!selected || soldOut || maxedOut) return;
    addItem(product, selected);
    const variantLabel = [selected.colour, selected.size]
      .filter(Boolean)
      .join(", ");

    toast.success(
      <div>
        <p>Item is added to your cart</p>
        <Link
          to="/cart"
          className="mt-1 inline-block text-xs text-sand underline underline-offset-4 transition-colors hover:text-cream"
        >
          View cart
        </Link>
      </div>,
    );
  };
  const handleDotClick = (index) => {
    if (index === imageIndex) return;
    setImageIndex(index);
  };
  return (
    <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-12 sm:pt-14 lg:pt-16 pb-4 sm:pb-6 overflow-x-hidden">
      <Link
        to="/"
        state={{ restoreScroll: true }}
        className="inline-block text-[0.6rem] uppercase tracking-[0.2em] text-mist transition-colors hover:text-cream mb-3"
      >
        ← Back to the collection
      </Link>

      {status.loading && <PageSkeleton />}

      {status.error && (
        <p
          role="alert"
          className="rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
        >
          {status.error}
        </p>
      )}

      {!status.loading && !status.error && product && (
        <div className="grid gap-2 sm:gap-3 lg:grid-cols-2 lg:gap-6 items-start">
          {/* Image Gallery */}
          <div className="ml-auto mr-4 sm:mx-auto w-full max-w-[320px] sm:max-w-[360px] lg:max-w-[400px] lg:mx-0">
            <div className="relative aspect-[3/4] max-h-[64vh] overflow-hidden rounded-xl border border-white/10 bg-stone/60">
              {product.isNew && (
                <span className="absolute left-3 top-3 rounded-full bg-ink/80 px-3 py-1 text-[0.55rem] uppercase tracking-[0.2em] text-cream backdrop-blur-sm">
                  New in
                </span>
              )}

              {images.length > 1 && (
                <span className="absolute right-3 top-3 rounded-full bg-ink/80 px-3 py-1 text-[0.55rem] uppercase tracking-[0.2em] text-sand backdrop-blur-sm">
                  {imageIndex + 1} / {images.length}
                </span>
              )}

              <div className="relative h-full w-full">
                {activeImage ? (
                  <img
                    src={activeImage}
                    alt={product.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-[0.6rem] uppercase tracking-[0.2em] text-mist">
                    No image
                  </div>
                )}
              </div>

              {soldOut && (
                <span className="absolute left-3 bottom-3 rounded-full bg-ink/80 px-3 py-1 text-[0.55rem] uppercase tracking-[0.2em] text-sand backdrop-blur-sm">
                  Sold out
                </span>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={showPrevImage}
                    aria-label="Previous image"
                    className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-ink/70 p-1.5 text-cream backdrop-blur-sm transition-colors hover:bg-ink"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={showNextImage}
                    aria-label="Next image"
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-ink/70 p-1.5 text-cream backdrop-blur-sm transition-colors hover:bg-ink"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>

            {images.length > 1 && (
              <div className="mt-2 flex items-center justify-center gap-2 w-full">
                {images.map((src, index) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => handleDotClick(index)}
                    aria-label={`View image ${index + 1} of ${images.length}`}
                    aria-current={index === imageIndex}
                    className={`h-1.5 rounded-full transition-all ${
                      index === imageIndex
                        ? "w-5 bg-cream"
                        : "w-1.5 bg-white/20 hover:bg-white/40"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Product Details */}
          <div className="flex flex-col space-y-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sand/30 px-3 py-1 text-[0.6rem] uppercase tracking-[0.2em] text-sand">
                <Scissors className="h-3 w-3" />
                {product.category || "Uncategorized"}
              </span>
              <h1 className="mt-1.5 font-sans text-xl sm:text-2xl font-extralight leading-tight tracking-tight text-cream">
                {product.name}
              </h1>
              <p className="mt-1 text-base sm:text-lg font-light tracking-wide text-sand">
                {formatPrice(product.price ?? 0)}{" "}
                <span className="text-xs font-light text-mist/70">
                  incl. all taxes
                </span>
              </p>
            </div>

            {product.description && (
              <p className="text-xs sm:text-sm font-light leading-relaxed text-mist max-w-sm">
                {product.description}
              </p>
            )}

            {product.details?.tags &&
              Array.isArray(product.details.tags) &&
              product.details.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {product.details.tags.map((label) => {
                    const Icon = getTagIcon(label);
                    return (
                      <span
                        key={label}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 text-xs font-light text-mist"
                      >
                        <Icon className="h-3.5 w-3.5 text-sand" />
                        {label}
                      </span>
                    );
                  })}
                </div>
              )}

            {colours.length > 0 && (
              <fieldset>
                <div className="flex items-baseline justify-between">
                  <legend className="text-[0.6rem] uppercase tracking-[0.2em] text-mist">
                    Colour
                  </legend>
                  {selected?.colour ? (
                    <span className="text-[0.6rem] uppercase tracking-[0.2em] text-cream">
                      {selected.colour}
                    </span>
                  ) : null}
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {colours.map((colour) => (
                    <button
                      key={colour}
                      type="button"
                      onClick={() => selectColour(colour)}
                      aria-pressed={selected?.colour === colour}
                      className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 sm:px-3 sm:py-1.5 text-xs sm:text-sm font-light transition-colors ${
                        selected?.colour === colour
                          ? "border-cream text-cream"
                          : "border-white/15 text-sand hover:border-cream/60"
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-white/20"
                        style={{ backgroundColor: swatchColour(colour) }}
                      />
                      {colour}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {sizes.length > 0 && (
              <fieldset>
                <legend className="text-[0.6rem] uppercase tracking-[0.2em] text-mist">
                  Size
                </legend>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {sizes.map((size) => {
                    const match = variantFor(selected?.colour, size);
                    const isSelected = selected?.size === size;

                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={!match}
                        onClick={() => chooseVariant(match)}
                        aria-pressed={isSelected}
                        title={
                          match
                            ? undefined
                            : `Not available in ${selected?.colour}`
                        }
                        className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border text-xs sm:text-sm font-light transition-colors ${
                          !match
                            ? "cursor-not-allowed border-white/10 text-mist/40 line-through"
                            : isSelected
                              ? "border-cream bg-cream text-ink"
                              : "border-white/15 text-sand hover:border-cream/60"
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {selected && (
              <div className="flex h-4 items-center gap-2">
                {soldOut ||
                maxedOut ||
                selected.stock <= LOW_STOCK_THRESHOLD ? (
                  <>
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        soldOut || maxedOut ? "bg-red-400" : "bg-amber-400"
                      }`}
                    />

                    {soldOut ? (
                      <p className="text-xs sm:text-sm font-medium text-red-400">
                        Sold out
                      </p>
                    ) : maxedOut ? (
                      <p className="text-xs sm:text-sm font-medium text-red-400">
                        All items are in your cart
                      </p>
                    ) : (
                      <p className="text-xs sm:text-sm font-light text-mist">
                        Only {selected.stock} left
                      </p>
                    )}
                  </>
                ) : (
                  <></>
                )}
              </div>
            )}

            {selected && inCart > 0 ? (
              <div className="flex w-full items-center gap-2">
                <button
                  type="button"
                  onClick={() => removeItem(selected.id)}
                  className="flex-1 rounded-full border border-red-400/30 bg-transparent py-2.5 text-xs sm:text-sm font-medium tracking-wide text-red-400 transition-colors hover:bg-red-400/10"
                >
                  Remove from cart
                </button>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={soldOut || maxedOut}
                  className="flex-1 rounded-full bg-cream py-2.5 text-xs sm:text-sm font-medium tracking-wide text-ink transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:border disabled:border-white/15 disabled:bg-stone disabled:text-mist"
                >
                  {maxedOut ? "Max reached" : "Add more"}
                </button>
                <button
                  type="button"
                  disabled
                  aria-label="Wishlist (coming soon)"
                  title="Wishlist coming soon"
                  className="flex h-10 w-10 shrink-0 cursor-not-allowed items-center justify-center rounded-full border border-white/15 text-mist/40"
                >
                  <Heart className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="flex w-full items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={!selected || soldOut}
                  className="flex-[3] rounded-full bg-cream py-2.5 text-xs sm:text-sm font-medium tracking-wide text-ink transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:border disabled:border-white/15 disabled:bg-stone disabled:text-mist"
                >
                  Add to cart
                </button>
                <button
                  type="button"
                  disabled
                  aria-label="Wishlist (coming soon)"
                  title="Wishlist coming soon"
                  className="flex h-10 w-10 shrink-0 cursor-not-allowed items-center justify-center rounded-full border border-white/15 text-mist/40"
                >
                  <Heart className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
