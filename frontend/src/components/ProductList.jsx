/**
 * The catalogue section on the landing page: infinite-scroll grid of cards
 * using cursor-based pagination. Scroll restoration is owned here.
 * The AISearchBox triggers a Milvus semantic search via the backend;
 * results replace the scroll list until the user clears them.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import ProductCard from "./ProductCard";
import { getProducts, aiSearchProducts } from "../api/products";
import { useScrollMemory } from "../hooks/useScrollMemory";
import useInfiniteList from "../hooks/useInfiniteList";
import { PAGE_LIMIT } from "../config";
import AISearchBox from "./AISearchBox";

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

  // AI search state
  const [aiQuery, setAiQuery] = useState(() => {
    return sessionStorage.getItem("ai_search_query") || "";
  });
  const [aiResults, setAiResults] = useState(() => {
    const saved = sessionStorage.getItem("ai_search_results");
    try {
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  const showAiMode = aiResults !== null || aiLoading;
  const displayItems = showAiMode ? (aiResults ?? []) : items;
  const isPageLoading = showAiMode ? aiLoading : loading;
  const hasPageData = displayItems.length > 0;

  useScrollMemory(!isPageLoading && hasPageData);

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

  // If query is deleted or cleared, reset state and session storage
  useEffect(() => {
    if (!aiQuery) {
      setAiResults(null);
      setAiError("");
      sessionStorage.removeItem("ai_search_query");
      sessionStorage.removeItem("ai_search_results");
    }
  }, [aiQuery]);

  const handleAiSearch = async (query) => {
    setAiLoading(true);
    setAiError("");
    setAiResults(null);
    setAiQuery(query);
    sessionStorage.setItem("ai_search_query", query);
    try {
      const results = await aiSearchProducts(query);
      setAiResults(results);
      sessionStorage.setItem("ai_search_results", JSON.stringify(results));
    } catch (err) {
      setAiError(err.message || "AI search failed. Please try again.");
    } finally {
      setAiLoading(false);
    }
  };

  const clearAiResults = () => {
    setAiQuery("");
    setAiResults(null);
    setAiError("");
    sessionStorage.removeItem("ai_search_query");
    sessionStorage.removeItem("ai_search_results");
  };

  return (
    <section
      id="shop"
      className="mx-auto max-w-7xl px-6 py-10 md:py-14 lg:px-10"
    >
      <div className="mb-12 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
        <div className="flex flex-col gap-3">
          <h2 className="font-sans text-4xl font-extralight leading-none tracking-tight text-cream sm:text-5xl">
            The collection
          </h2>
          <p className="text-sm font-light leading-relaxed text-mist whitespace-nowrap">
            Hand-picked suits, sarees, dupattas and fabric from the best weavers
            and designers in Pakistan, curated for you.
          </p>
        </div>

        <AISearchBox
          onSearch={handleAiSearch}
          query={aiQuery}
          setQuery={setAiQuery}
        />
      </div>

      {/* AI results banner */}
      {showAiMode && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-amber-300/20 bg-amber-300/5 px-4 py-3">
          <p className="text-sm font-light text-amber-300/90">
            {aiLoading
              ? "Searching with AI…"
              : `${aiResults?.length ?? 0} AI-matched result${aiResults?.length === 1 ? "" : "s"}`}
          </p>
          {!aiLoading && (
            <button
              type="button"
              onClick={clearAiResults}
              className="text-xs font-light text-mist/60 transition-colors hover:text-cream"
            >
              Clear · show all
            </button>
          )}
        </div>
      )}

      {/* AI search error */}
      {aiError && (
        <p
          role="alert"
          className="mb-6 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
        >
          {aiError}
        </p>
      )}

      {/* Normal catalogue fetch error */}
      {error && !showAiMode && (
        <p
          role="alert"
          className="rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
        >
          {error}
        </p>
      )}

      {(!error || showAiMode) && (
        <>
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
            {displayItems.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
            {(loading || aiLoading) &&
              Array.from({ length: SKELETON_COUNT }, (_, i) => (
                <CardSkeleton key={`sk-${i}`} />
              ))}
          </div>

          {/* Empty states */}
          {showAiMode && !aiLoading && aiResults?.length === 0 && (
            <p className="mt-10 text-center text-sm font-light text-mist/70">
              No matching products found. Try a different description.
            </p>
          )}

          {!showAiMode && !hasMore && items.length === 0 && (
            <p className="text-sm font-light text-mist">
              No products to show just yet. Please check back soon.
            </p>
          )}

          {!showAiMode && !hasMore && items.length > 0 && (
            <p className="mt-10 text-center text-xs font-light text-mist/40">
              You&rsquo;ve seen everything
            </p>
          )}

          {!showAiMode && (
            <div ref={sentinelRef} className="h-1" aria-hidden="true" />
          )}
        </>
      )}
    </section>
  );
}
