/**
 * A single product, at /products/:id — gallery, variant selector and details.
 * Variants drive the page: add to cart adds the selected variant, not the product.
 */

import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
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
const formatKey = (key) => key.charAt(0).toUpperCase() + key.slice(1);
const formatValue = (value) =>
  Array.isArray(value) ? value.join(", ") : String(value);

function PageSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
      <div className="aspect-[3/4] rounded-xl border border-white/10 bg-stone/60" />
      <div className="space-y-3 pt-1">
        <div className="h-2 w-1/4 rounded bg-stone/80" />
        <div className="h-6 w-3/4 rounded bg-stone/80" />
        <div className="h-4 w-1/3 rounded bg-stone/80" />
        <div className="h-16 w-full rounded bg-stone/80" />
        <div className="h-10 w-1/2 rounded bg-stone/80" />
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

  // Opening a product still lands at the top; back and forward between products
  // return to where you were.
  useScrollMemory(!status.loading);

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

  const handleAddToCart = () => {
    if (!selected || soldOut || maxedOut) return;
    addItem(product, selected);
    const variantLabel = [selected.colour, selected.size]
      .filter(Boolean)
      .join(", ");
    const added = variantLabel
      ? `${product.name} (${variantLabel}) added to your cart.`
      : `${product.name} added to your cart.`;

    // The only toast that carries a link, so it passes JSX rather than a
    // string — react-toastify renders whatever content it is given, which is
    // how the old `action` option is expressed here.
    toast.success(
      <div>
        <p>{added}</p>
        <Link
          to="/cart"
          className="mt-1 inline-block text-xs text-sand underline underline-offset-4 transition-colors hover:text-cream"
        >
          View cart
        </Link>
      </div>,
    );
  };

  const detailEntries = Object.entries(product?.details ?? {}).filter(
    ([, value]) => value !== null && value !== undefined && value !== "",
  );

  return (
    <main className="mx-auto max-w-full px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24 lg:pt-28 pb-6 sm:pb-8 lg:pb-10 min-h-screen">
      {/* state.restoreScroll asks Home to return you to where you were browsing.
          A plain link here pushes a new entry, which would otherwise land at the
          top; navigate(-1) would be wrong too, since one step back from a product
          reached via another product is that other product, not the collection. */}
      <Link
        to="/"
        state={{ restoreScroll: true }}
        className="inline-block text-[0.65rem] uppercase tracking-[0.2em] text-mist transition-colors hover:text-cream mb-6"
      >
        &larr; Back to the collection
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
        <div className="grid gap-6 sm:gap-8 lg:grid-cols-2 lg:gap-12">
          {/* Image Gallery */}
          <div className="space-y-3">
            <div className="relative aspect-[3/4] overflow-hidden rounded-xl border border-white/10 bg-stone/60">
              {activeImage ? (
                <img
                  src={activeImage}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-[0.65rem] uppercase tracking-[0.2em] text-mist">
                  No image
                </div>
              )}
              {soldOut && (
                <span className="absolute left-3 top-3 rounded-full bg-ink/80 px-3 py-1 text-[0.6rem] uppercase tracking-[0.2em] text-sand backdrop-blur-sm">
                  Sold out
                </span>
              )}
            </div>

            {images.length > 1 && (
              <div className="flex flex-wrap gap-2">
                {images.map((src, index) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setImageIndex(index)}
                    aria-label={`View image ${index + 1} of ${images.length}`}
                    aria-current={index === imageIndex}
                    className={`h-20 w-16 sm:h-24 sm:w-20 overflow-hidden rounded-lg border transition-colors ${
                      index === imageIndex
                        ? "border-cream"
                        : "border-white/10 hover:border-cream/50"
                    }`}
                  >
                    <img
                      src={src}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Details */}
          <div className="flex flex-col space-y-4">
            <div>
              <p className="text-[0.65rem] uppercase tracking-[0.2em] text-mist">
                {product.category}
              </p>
              <h1 className="mt-2 font-sans text-2xl sm:text-3xl lg:text-4xl font-extralight leading-tight tracking-tight text-cream">
                {product.name}
              </h1>
              <p className="mt-2 text-lg sm:text-xl font-light tracking-wide text-sand">
                {formatPrice(product.price)}
              </p>
            </div>

            {product.description && (
              <p className="text-sm font-light leading-relaxed text-mist">
                {product.description}
              </p>
            )}

            {colours.length > 0 && (
              <fieldset>
                <legend className="text-[0.65rem] uppercase tracking-[0.2em] text-mist">
                  Colour
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {colours.map((colour) => (
                    <button
                      key={colour}
                      type="button"
                      onClick={() => selectColour(colour)}
                      aria-pressed={selected?.colour === colour}
                      className={`rounded-full border px-3 py-1.5 sm:px-4 sm:py-2 text-sm font-light transition-colors ${
                        selected?.colour === colour
                          ? "border-cream bg-cream text-ink"
                          : "border-white/15 text-sand hover:border-cream/60"
                      }`}
                    >
                      {colour}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {sizes.length > 0 && (
              <fieldset>
                <legend className="text-[0.65rem] uppercase tracking-[0.2em] text-mist">
                  Size
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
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
                        className={`rounded-full border px-3 py-1.5 sm:px-4 sm:py-2 text-sm font-light transition-colors ${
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
              <div>
                {soldOut ? (
                  <p className="text-sm font-medium text-red-400">Sold out</p>
                ) : maxedOut ? (
                  <p className="text-sm font-medium text-red-400">
                    All in your cart
                  </p>
                ) : selected.stock <= LOW_STOCK_THRESHOLD ? (
                  <p className="text-sm font-light text-mist">
                    Only {selected.stock} left
                  </p>
                ) : (
                  <p className="text-sm font-light text-mist">In stock</p>
                )}
              </div>
            )}

            {selected && inCart > 0 ? (
              <div className="flex gap-3 w-full">
                <button
                  type="button"
                  onClick={() => removeItem(selected.id)}
                  className="flex-1 rounded-full border border-red-400/30 bg-transparent py-3 text-sm font-medium tracking-wide text-red-400 transition-colors hover:bg-red-400/10"
                >
                  Remove from cart
                </button>
                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={soldOut || maxedOut}
                  className="flex-1 rounded-full bg-cream py-3 text-sm font-medium tracking-wide text-ink transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:border disabled:border-white/15 disabled:bg-stone disabled:text-mist"
                >
                  {maxedOut ? "Max reached" : "Add more"}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!selected || soldOut}
                className="w-full rounded-full bg-cream py-3 text-sm font-medium tracking-wide text-ink transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:border disabled:border-white/15 disabled:bg-stone disabled:text-mist"
              >
                Add to cart
              </button>
            )}

            {detailEntries.length > 0 && (
              <dl className="border-t border-white/10 pt-4 text-sm font-light">
                {detailEntries.map(([key, value]) => (
                  <div
                    key={key}
                    className="flex gap-4 border-b border-white/10 py-2"
                  >
                    <dt className="w-24 sm:w-32 shrink-0 text-mist">
                      {formatKey(key)}
                    </dt>
                    <dd className="text-sand">{formatValue(value)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
