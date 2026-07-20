/**
 * A single product, at /products/:id — gallery, variant selector and details.
 * Variants drive the page: add to cart adds the selected variant, not the product.
 */

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getProduct } from '../api/products'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { formatPrice } from '../lib/format'

const LOW_STOCK_THRESHOLD = 5
const defaultVariantId = (variants = []) =>
  (variants.find((variant) => variant.stock > 0) ?? variants[0])?.id ?? null

const SIZE_ORDER = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']

const sizeRank = (size) => {
  const index = SIZE_ORDER.indexOf(size.trim().toUpperCase()) // sorting sizes 
  return index === -1 ? SIZE_ORDER.length : index
}
const formatKey = (key) => key.charAt(0).toUpperCase() + key.slice(1)
const formatValue = (value) => (Array.isArray(value) ? value.join(', ') : String(value))

function PageSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div className="aspect-[3/4] rounded-xl border border-white/10 bg-stone/60" />
      <div className="space-y-4 pt-2">
        <div className="h-2 w-1/4 rounded bg-stone/80" />
        <div className="h-6 w-3/4 rounded bg-stone/80" />
        <div className="h-4 w-1/3 rounded bg-stone/80" />
        <div className="h-20 w-full rounded bg-stone/80" />
        <div className="h-10 w-1/2 rounded bg-stone/80" />
      </div>
    </div>
  )
}

export default function ProductDetail() {
  const { id } = useParams()
  const { addItem, items } = useCart()
  const { toast } = useToast()
  const [product, setProduct] = useState(null)
  const [status, setStatus] = useState({ loading: true, error: '' })
  const [variantId, setVariantId] = useState(null)
  const [imageIndex, setImageIndex] = useState(0)

  useEffect(() => { //scrolls to top when product ID changes (navigating to a new product).
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [id])

  useEffect(() => {
    let ignore = false
    setStatus({ loading: true, error: '' })

    getProduct(id)
      .then((data) => {
        if (ignore) return
        setProduct(data)
        setVariantId(defaultVariantId(data.variants))
        setImageIndex(0)
        setStatus({ loading: false, error: '' })
      })
      .catch((err) => {
        if (ignore) return
        setStatus({ loading: false, error: err.message })
      })

    return () => {
      ignore = true
    }
  }, [id])

  const variants = product?.variants ?? []
  const selected = variants.find((variant) => variant.id === variantId) ?? null
  const colours = [...new Set(variants.map((variant) => variant.colour).filter(Boolean))]
  const sizes = [...new Set(variants.map((variant) => variant.size).filter(Boolean))].sort(
    (a, b) => sizeRank(a) - sizeRank(b)
  )

  const variantFor = (colour, size) =>
    variants.find((variant) => variant.colour === colour && variant.size === size)

  const chooseVariant = (variant) => {
    if (!variant) return
    setVariantId(variant.id)
    setImageIndex(0)
  }

  const selectColour = (colour) =>
    chooseVariant(
      variantFor(colour, selected?.size) ?? variants.find((variant) => variant.colour === colour)
    )

  const images = selected?.images ?? []
  const activeImage = images[imageIndex] ?? null
  const soldOut = selected ? selected.stock <= 0 : true
  const inCart = items.find((line) => line.variantId === selected?.id)?.quantity ?? 0
  const maxedOut = Boolean(selected) && !soldOut && inCart >= selected.stock

  const handleAddToCart = () => {
    if (!selected || soldOut || maxedOut) return
    addItem(product, selected)
    // Names the variant because a cart line is a variant, not a product: after
    // adding two sizes of the same kurta, "Added to your cart" alone would not
    // say which one just went in.
    const variantLabel = [selected.colour, selected.size].filter(Boolean).join(', ')
    toast(variantLabel ? `${product.name} (${variantLabel}) added to your cart.` : `${product.name} added to your cart.`,
      { action: { to: '/cart', label: 'View cart' } })
  }

  const detailEntries = Object.entries(product?.details ?? {}).filter(
    ([, value]) => value !== null && value !== undefined && value !== ''
  )

  return (
    <main className="mx-auto max-w-7xl px-6 pb-24 pt-24 md:pt-28 lg:px-10">
      <Link
        to="/"
        className="text-[0.65rem] uppercase tracking-[0.2em] text-mist transition-colors hover:text-cream">
        &larr; Back to the collection
      </Link>

      <div className="mt-8">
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
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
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
                <div className="mt-4 flex flex-wrap gap-3">
                  {images.map((src, index) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setImageIndex(index)}
                      aria-label={`View image ${index + 1} of ${images.length}`}
                      aria-current={index === imageIndex}
                      className={`h-24 w-20 overflow-hidden rounded-lg border transition-colors ${index === imageIndex
                          ? 'border-cream'
                          : 'border-white/10 hover:border-cream/50'
                        }`}
                    >
                      <img src={src} alt="" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="text-[0.65rem] uppercase tracking-[0.2em] text-mist">
                {product.category}
              </p>
              <h1 className="mt-3 font-sans text-3xl font-extralight leading-tight tracking-tight text-cream sm:text-4xl">
                {product.name}
              </h1>
              <p className="mt-4 text-xl font-light tracking-wide text-sand">
                {formatPrice(product.price)}
              </p>

              {product.description && (
                <p className="mt-6 text-sm font-light leading-relaxed text-mist">
                  {product.description}
                </p>
              )}

              {colours.length > 0 && (
                <fieldset className="mt-8">
                  <legend className="text-[0.65rem] uppercase tracking-[0.2em] text-mist">
                    Colour
                  </legend>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {colours.map((colour) => (
                      <button
                        key={colour}
                        type="button"
                        onClick={() => selectColour(colour)}
                        aria-pressed={selected?.colour === colour}
                        className={`rounded-full border px-4 py-2 text-sm font-light transition-colors ${selected?.colour === colour
                            ? 'border-cream bg-cream text-ink'
                            : 'border-white/15 text-sand hover:border-cream/60'
                          }`}
                      >
                        {colour}
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}

              {sizes.length > 0 && (
                <fieldset className="mt-6">
                  <legend className="text-[0.65rem] uppercase tracking-[0.2em] text-mist">
                    Size
                  </legend>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {sizes.map((size) => {
                      const match = variantFor(selected?.colour, size)
                      const isSelected = selected?.size === size

                      return (
                        <button
                          key={size}
                          type="button"
                          disabled={!match}
                          onClick={() => chooseVariant(match)}
                          aria-pressed={isSelected}
                          title={match ? undefined : `Not available in ${selected?.colour}`}
                          className={`rounded-full border px-4 py-2 text-sm font-light transition-colors ${!match
                              ? 'cursor-not-allowed border-white/10 text-mist/40 line-through'
                              : isSelected
                                ? 'border-cream bg-cream text-ink'
                                : 'border-white/15 text-sand hover:border-cream/60'
                            }`}
                        >
                          {size}
                        </button>
                      )
                    })}
                  </div>
                </fieldset>
              )}

              {selected && (
                <p className="mt-6 text-sm font-light text-mist">
                  {soldOut
                    ? 'Sold out'
                    : selected.stock <= LOW_STOCK_THRESHOLD
                      ? `Only ${selected.stock} left`
                      : 'In stock'}
                </p>
              )}

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!selected || soldOut || maxedOut}
                className="mt-6 w-full rounded-full bg-cream py-3.5 text-sm font-medium tracking-wide text-ink transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:border disabled:border-white/15 disabled:bg-stone disabled:text-mist"
              >
                {soldOut ? 'Sold out' : maxedOut ? 'All in your cart' : 'Add to cart'}
              </button>

              {detailEntries.length > 0 && (
                <dl className="mt-10 border-t border-white/10 text-sm font-light">
                  {detailEntries.map(([key, value]) => (
                    <div
                      key={key}
                      className="flex gap-6 border-b border-white/10 py-3"
                    >
                      <dt className="w-32 shrink-0 text-mist">{formatKey(key)}</dt>
                      <dd className="text-sand">{formatValue(value)}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
