/**
 * The catalogue section on the landing page: infinite-scroll grid of cards
 * using cursor-based pagination. Scroll restoration is owned here.
 */

import { useCallback, useEffect, useRef } from "react";
import ProductCard from "./ProductCard";
import { getProducts } from "../api/products";
import { useScrollMemory } from "../hooks/useScrollMemory";
import useInfiniteList from "../hooks/useInfiniteList";
import { PAGE_LIMIT } from "../config";

const SKELETON_COUNT = 8;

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
  );
}

export default function ProductList() {
  const fetchFn = useCallback((params) => getProducts(params), []);
  const { items, hasMore, loading, error, loadMore } = useInfiniteList(
    fetchFn,
    { limit: PAGE_LIMIT },
  );

  const sentinelRef = useRef(null);
  useScrollMemory(!loading && items.length > 0);

  useEffect(() => {
    loadMore();
  }, []);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && hasMore && !loading) loadMore();
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, loadMore]);

  return (
    <section
      id="shop"
      className="mx-auto max-w-7xl px-6 py-10 md:py-14 lg:px-10"
    >
      <div className="mb-12 flex flex-col gap-3">
        <h2 className="font-sans text-4xl font-extralight leading-none tracking-tight text-cream sm:text-5xl">
          The collection
        </h2>
        <p className="text-sm font-light leading-relaxed text-mist whitespace-nowrap">
          Hand-picked suits, sarees, dupattas and fabric from the best weavers
          and designers in Pakistan, curated for you.
        </p>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
        >
          {error}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
            {loading &&
              Array.from({ length: SKELETON_COUNT }, (_, i) => (
                <CardSkeleton key={`sk-${i}`} />
              ))}
          </div>

          {!hasMore && items.length === 0 && (
            <p className="text-sm font-light text-mist">
              No products to show just yet. Please check back soon.
            </p>
          )}

          {!hasMore && items.length > 0 && (
            <p className="mt-10 text-center text-xs font-light text-mist/40">
              You&rsquo;ve seen everything
            </p>
          )}

          <div ref={sentinelRef} className="h-1" aria-hidden="true" />
        </>
      )}
    </section>
  );
}
