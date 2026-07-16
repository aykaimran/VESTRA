/**
 * The catalogue section on the landing page: fetches every product once on
 * mount and lays them out as a grid of cards.
 *
 * Owns the whole request lifecycle so Home stays a plain composition of
 * sections. The three states are mutually exclusive — skeletons while loading,
 * the error panel if the request failed, the grid otherwise.
 *
 * The skeletons are placeholders in the real card's 3:4 shape rather than a
 * spinner, so the page does not jump when the images arrive.
 *
 * `ignore` in the effect guards against a state update after unmount, and
 * against the out-of-order response React's StrictMode double-mount can cause
 * in development.
 */

import { useEffect, useState } from 'react'
import ProductCard from './ProductCard'
import { getProducts } from '../api/products'

const SKELETON_COUNT = 8

function CardSkeleton() {
  return (
    <div>
      <div className="aspect-[3/4] rounded-xl border border-white/10 bg-stone/60" />
      <div className="mt-4 space-y-2">
        <div className="h-2 w-1/3 rounded bg-stone/80" />
        <div className="h-3 w-4/5 rounded bg-stone/80" />
        <div className="h-3 w-1/4 rounded bg-stone/80" />
      </div>
    </div>
  )
}

export default function ProductList() {
  const [products, setProducts] = useState([])
  const [status, setStatus] = useState({ loading: true, error: '' })

  useEffect(() => {
    let ignore = false

    getProducts()
      .then((data) => {
        if (ignore) return
        setProducts(data)
        setStatus({ loading: false, error: '' })
      })
      .catch((err) => {
        if (ignore) return
        setStatus({ loading: false, error: err.message })
      })

    return () => {
      ignore = true
    }
  }, [])

  return (
    <section id="shop" className="mx-auto max-w-7xl px-6 py-20 md:py-28 lg:px-10">
      <div className="mb-12 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="mt-3 font-sans text-4xl font-extralight leading-none tracking-tight text-cream sm:text-5xl">
            The collection
          </h2>
        </div>
        <p className="max-w-xs text-sm font-light leading-relaxed text-mist">
          Hand-picked suits, sarees, dupattas and fabric from the best weavers and designers in Pakistan, curated for you.
        </p>
      </div>

      {status.error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
        >
          {status.error}
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
          {status.loading
            ? Array.from({ length: SKELETON_COUNT }, (_, i) => <CardSkeleton key={i} />)
            : products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
        </div>
      )}

      {!status.loading && !status.error && products.length === 0 && (
        <p className="text-sm font-light text-mist">
          No products to show just yet. Please check back soon.
        </p>
      )}
    </section>
  )
}
