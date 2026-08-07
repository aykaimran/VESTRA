/**
 * The admin product screen, at /admin/products: add, edit, delete, and adjust
 * stock.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  fetchStockOverview,
  fetchCategories,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadVariantImage,
  createVariant,
  updateProductVariant,
  deleteProductVariant,
} from "../../api/admin";
import { formatPlainPrice, formatPrice } from "../../utils/format";
import { toast } from "react-toastify";
import AdminLayout from "../../layouts/AdminLayout";
import ProductEditor from "./ProductEditor";
import ConfirmDialog from "./shared/ConfirmDialog";
import StatCard from "./shared/StatCard";
import CopyButton from "./shared/CopyButton";
import { useQueryState } from "../../hooks/useQueryState";
import { useSearchParams, useNavigate } from "react-router-dom";
import FilterDropdown from "./shared/FilterDropdown";
import { fetchReviews } from "../../api/reviews";
import AdminImportProducts from "./AdminImportProducts";
import useInfiniteList from "../../hooks/useInfiniteList";
import { PAGE_LIMIT } from "../../config";
import { useDebounce } from "../../hooks/useDebounce";

const HIGHLIGHT_MS = 3000;
const LOW_STOCK = 5;
const GRID =
  "grid grid-cols-[3.5rem_minmax(0,2.5fr)_6rem_8rem_9rem_minmax(0,0.8fr)_4rem_7rem] items-center gap-3";
const stockLevel = (stock) =>
  stock === 0 ? "out" : stock <= LOW_STOCK ? "low" : "ok";
const STAT_ICON = {
  products:
    "M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9",
  low: "M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z",
  value:
    "M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33",
};

const TABS = [
  { key: "all", label: "All products", dot: "#e9e4da" },
  { key: "low", label: "Low stock", dot: "#c98500" },
  { key: "out", label: "Sold out", dot: "#e05252" },
];
const CATEGORY_TONES = [
  "border-sky-400/30 bg-sky-400/10 text-sky-300",
  "border-violet-400/30 bg-violet-400/10 text-violet-300",
  "border-amber-400/30 bg-amber-400/10 text-amber-300",
  "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  "border-indigo-400/30 bg-indigo-400/10 text-indigo-300",
  "border-teal-400/30 bg-teal-400/10 text-teal-300",
];

const categoryTone = (name = "") => {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1)
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return CATEGORY_TONES[hash % CATEGORY_TONES.length];
};

function CategoryPill({ category }) {
  if (!category) return <span className="text-xs text-mist/40">—</span>;

  return (
    <span
      title={category}
      className={`inline-block max-w-full truncate rounded-full border px-2.5 py-1 text-[0.65rem] font-light ${categoryTone(
        category,
      )}`}
    >
      {category}
    </span>
  );
}

const BADGE_TONES = {
  out: "border-red-400/40 bg-red-400/10 text-red-400",
  low: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  ok: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
};

function StockBadge({ stock }) {
  const colorClass =
    stock === 0
      ? "text-red-400"
      : stock <= LOW_STOCK
        ? "text-amber-300"
        : "text-emerald-300";

  return (
    <span className={`text-sm font-light tabular-nums ${colorClass}`}>
      {stock}
    </span>
  );
}
const HEAD_CELL =
  "flex items-center gap-1 text-[0.6rem] uppercase leading-none tracking-[0.15em] h-full py-2";

const HEAD_ALIGN = {
  left: "justify-start",
  right: "justify-end",
  center: "justify-center",
};

function HeadCell({ label, align = "left" }) {
  return (
    <span className={`${HEAD_CELL} ${HEAD_ALIGN[align]} text-mist/60`}>
      {label}
    </span>
  );
}

function ProductRow({
  product,
  reviewCount,
  onEdit,
  onDelete,
  onPreviewImage,
  highlighted,
}) {
  return (
    <li
      id={`product-${product.id}`}
      className={`scroll-mt-24 transition-shadow duration-500 border-b border-white/5 last:border-b-0 ${
        highlighted
          ? "rounded-lg ring-2 ring-inset ring-sky-300/70"
          : "ring-0 ring-transparent"
      }`}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={onEdit}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === "Space") {
            event.preventDefault();
            onEdit();
          }
        }}
        aria-label={`Edit ${product.name}`}
        className={`${GRID} group cursor-pointer px-4 py-3 transition-colors hover:bg-white/[0.04] focus:bg-white/[0.04] focus:outline-none`}
      >
        {/* Image - Column 1 */}
        <div className="h-12 w-11 overflow-hidden rounded border border-white/10 bg-stone/60 flex-shrink-0">
          {product.variants?.[0]?.images?.[0] ? (
            <img
              src={
                product.variants[0].images[0].url ||
                product.variants[0].images[0]
              }
              alt=""
              crossOrigin="anonymous"
              loading="lazy"
              className="h-full w-full object-cover cursor-zoom-in hover:opacity-80"
              onClick={(e) => {
                e.stopPropagation();
                onPreviewImage(
                  product.variants[0].images[0].url ||
                    product.variants[0].images[0],
                );
              }}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[0.45rem] uppercase tracking-wider text-mist/50">
              None
            </div>
          )}
        </div>

        {/* Product Name - Column 2 */}
        <div className="min-w-0">
          <p
            className="truncate text-sm font-light text-cream transition-colors group-hover:text-sand"
            title={product.name}
          >
            {product.name}
          </p>
          {product.description && (
            <p
              className="mt-0.5 truncate text-xs font-light text-mist/50"
              title={product.description}
            >
              {product.description}
            </p>
          )}
        </div>

        {/* Code column - Column 3 */}
        <div
          className="flex items-center justify-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <span
            className="font-mono text-xs text-sand/80 truncate"
            title={product.code}
          >
            {product.code ?? "—"}
          </span>
          {product.code && (
            <CopyButton
              text={product.code}
              toastMessage={`Code ${product.code} copied!`}
              ariaLabel="Copy product code"
              className="p-0.5"
            />
          )}
        </div>

        {/* Variants - Column 4 (MOVED HERE) */}
        <p className="text-center text-xs font-light text-mist/60 tabular-nums">
          {product.variants.length}
        </p>

        {/* Category - Column 5 */}
        <div className="min-w-0 flex justify-center">
          <CategoryPill category={product.category} />
        </div>

        {/* Price - Column 6 */}
        <p className="text-center text-sm font-light tabular-nums text-cream">
          {formatPlainPrice(product.price)}
        </p>

        {/* Rating count - Column 7 */}
        <div className="flex items-center justify-center gap-1">
          {reviewCount > 0 ? (
            <span className="text-xs font-light tabular-nums text-cream">
              {reviewCount}
            </span>
          ) : (
            <span className="text-xs text-mist/30">—</span>
          )}
        </div>

        {/* Stock - Column 8 */}
        <div className="flex justify-center">
          <StockBadge stock={product.stock} />
        </div>
      </div>
    </li>
  );
}

export default function AdminProducts() {
  const [categories, setCategories] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [search, setSearch] = useQueryState("search", "");
  const debouncedSearch = useDebounce(search);
  const [level, setLevel] = useQueryState("level", "all");
  const [categoryFilter, setCategoryFilter] = useQueryState("category", "all");
  const [editing, setEditing] = useState(null); // null | 'new' | product id
  const [editorTab, setEditorTab] = useState("details");
  const [deleting, setDeleting] = useState(null);
  const [deleteState, setDeleteState] = useState({ busy: false, error: "" });
  const [previewImage, setPreviewImage] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [highlighted, setHighlighted] = useState(null);
  const focused = useRef(null);
  const sentinelRef = useRef(null);
  const navigate = useNavigate();

  const filters = useMemo(
    () => ({
      search: debouncedSearch ? debouncedSearch.trim() : "",
      ...(level !== "all" ? { stockLevel: level } : {}),
      ...(categoryFilter !== "all" ? { category: categoryFilter } : {}),
    }),
    [debouncedSearch, level, categoryFilter],
  );

  const fetchFn = useCallback((params) => fetchStockOverview(params), []);

  const {
    items: products,
    total,
    hasMore,
    loading,
    error,
    loadMore,
    reset,
  } = useInfiniteList(fetchFn, { limit: PAGE_LIMIT, filters });

  // Reset and reload when filters change
  const firstMount = useRef(true);
  useEffect(() => {
    if (firstMount.current) {
      firstMount.current = false;
      return;
    }
    reset();
  }, [debouncedSearch, level, categoryFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load first page or after reset
  useEffect(() => {
    if (!loading && !products.length && !error) loadMore();
  }, [products.length, loading, error]); // eslint-disable-line react-hooks/exhaustive-deps

  // IntersectionObserver sentinel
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

  useEffect(() => {
    let ignore = false;
    fetchReviews()
      .then((data) => {
        if (ignore) return;
        setReviews(data.data ?? []);
      })
      .catch((err) => console.error("Failed to load reviews:", err));
    fetchCategories()
      .then((data) => {
        if (ignore) return;
        setCategories(
          (data.data ?? []).map((c) => ({ id: c.id, name: c.name })),
        );
      })
      .catch(() => {});
    return () => {
      ignore = true;
    };
  }, []);

  const reviewsByProduct = useMemo(() => {
    const map = new Map();
    reviews.forEach((r) => {
      if (r.productId) {
        const id = Number(r.productId);
        map.set(id, (map.get(id) || 0) + 1);
      }
    });
    return map;
  }, [reviews]);

  const handleCreate = async (payload, variantFiles = []) => {
    const formData = new FormData();
    formData.append("code", payload.code);
    formData.append("name", payload.name);
    formData.append("price", payload.price);
    formData.append("categoryId", payload.categoryId);
    formData.append("description", payload.description || "");
    if (payload.details) {
      formData.append("details", JSON.stringify(payload.details));
    }
    formData.append("variants", JSON.stringify(payload.variants || []));

    variantFiles.forEach((files, idx) => {
      if (Array.isArray(files)) {
        files.forEach((file) => {
          formData.append(`images_${idx}`, file);
        });
      }
    });

    const created = await createProduct(formData);
    reset();
    toast.success(`${created.name} created.`);
  };

  const handleUpdate = async (id, payload, variantChanges) => {
    const deletedVariants = (variantChanges.deletedIds || []).map((vid) => ({
      id: vid,
      _destroy: true,
    }));

    const origVariantsMap = new Map();
    const editingProduct = products.find((p) => p.id === id);
    if (editingProduct?.variants) {
      editingProduct.variants.forEach((v) => origVariantsMap.set(v.id, v));
    }

    const updatedVariants = (variantChanges.updated || [])
      .map((v) => {
        const orig = origVariantsMap.get(v.id);
        const relativeImages = (v.images || []).map((img) => {
          let raw = img.url ?? "";
          if (raw.startsWith("http")) {
            try {
              raw = new URL(raw).pathname;
            } catch {}
          }
          const filename = raw
            .replace(/^\/?(clothes\/)?/i, "")
            .replace(/^\//, "");
          return { imageUrl: filename };
        });

        const varPatch = { id: v.id };
        let changed = false;

        if (!orig || v.size.trim() !== (orig.size || "")) {
          varPatch.size = v.size.trim();
          changed = true;
        }
        if (!orig || v.colour.trim() !== (orig.colour || "")) {
          varPatch.colour = v.colour.trim();
          changed = true;
        }
        if (!orig || Number(v.stock) !== (orig.stock || 0)) {
          varPatch.stock = Number(v.stock) || 0;
          changed = true;
        }
        if (
          !orig ||
          JSON.stringify(relativeImages) !== JSON.stringify(orig.images || [])
        ) {
          varPatch.images = relativeImages;
          changed = true;
        }

        return changed ? varPatch : null;
      })
      .filter(Boolean);

    const addedVariants = (variantChanges.added || []).map((v) => ({
      size: v.size.trim(),
      colour: v.colour.trim(),
      stock: Number(v.stock) || 0,
      images: [],
    }));

    const allVariantChanges = [
      ...deletedVariants,
      ...updatedVariants,
      ...addedVariants,
    ];

    const changes = {
      ...payload,
      ...(allVariantChanges.length > 0 ? { variants: allVariantChanges } : {}),
    };

    const hasNewFiles =
      variantChanges.updated?.some((v) => v.files?.length) ||
      variantChanges.added?.some((v) => v.files?.length);

    if (Object.keys(changes).length === 0 && !hasNewFiles) {
      toast.info("No changes to save.");
      return;
    }

    const updated =
      Object.keys(changes).length > 0
        ? await updateProduct(id, changes)
        : editingProduct;

    if (variantChanges.updated?.length) {
      await Promise.all(
        variantChanges.updated.map(async (v) => {
          if (v.files?.length) {
            for (let i = 0; i < v.files.length; i++) {
              await uploadVariantImage({
                variantId: v.id,
                file: v.files[i],
              });
            }
          }
        }),
      );
    }

    if (variantChanges.added?.length) {
      await Promise.all(
        variantChanges.added.map(async (v) => {
          if (v.files?.length) {
            const sizeNorm = v.size.trim().toLowerCase();
            const colourNorm = v.colour.trim().toLowerCase();
            const matched = updated.variants?.find(
              (uv) =>
                (uv.size || "").trim().toLowerCase() === sizeNorm &&
                (uv.colour || "").trim().toLowerCase() === colourNorm,
            );

            if (matched) {
              for (let i = 0; i < v.files.length; i++) {
                await uploadVariantImage({
                  variantId: matched.id,
                  file: v.files[i],
                });
              }
            }
          }
        }),
      );
    }

    reset();
    toast.success(`${updated.name} updated.`);
  };

  const handleDelete = async () => {
    setDeleteState({ busy: true, error: "" });
    try {
      await deleteProduct(deleting.id);
      reset();
      toast.success(`${deleting.name} deleted.`);
      setDeleting(null);
      setDeleteState({ busy: false, error: "" });
    } catch (err) {
      setDeleteState({ busy: false, error: err.message });
    }
  };

  const totals = useMemo(
    () => ({
      products: total,
      low: products.filter((p) => stockLevel(p.stock) === "low").length,
      out: products.filter((p) => stockLevel(p.stock) === "out").length,
      categories: new Set(products.map((p) => p.category).filter(Boolean)).size,
      value: products.reduce((sum, p) => sum + p.price * p.stock, 0),
    }),
    [products, total],
  );

  const editingProduct =
    editing && editing !== "new"
      ? products.find((p) => p.id === editing)
      : null;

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
    <AdminLayout
      title="Products"
      subtitle="Add, edit and restock the catalogue."
      action={
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => navigate("/admin/products/import")}
            className="rounded-xl border border-white/15 px-5 py-2.5 text-sm font-medium tracking-wide text-mist transition-all hover:border-cream/40 hover:text-cream"
          >
            <span className="flex items-center gap-2">
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                />
              </svg>
              Import Products
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditorTab("details");
              setEditing("new");
            }}
            className="rounded-xl bg-cream px-5 py-2.5 text-sm font-medium tracking-wide text-ink transition-all hover:bg-sand"
          >
            + New product
          </button>
        </div>
      }
    >
      {loading && products.length === 0 && (
        <div className="mt-6 space-y-2">
          {[0, 1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-14 rounded-lg border border-white/10 bg-stone/60 animate-pulse"
            />
          ))}
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="mt-6 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
        >
          {error}
        </p>
      )}

      {!error && (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              label="Products"
              value={totals.products}
              hint={`Across ${totals.categories} categor${
                totals.categories === 1 ? "y" : "ies"
              }`}
              accent="#3987e5"
              icon={STAT_ICON.products}
            />
            <StatCard
              label="Running low"
              value={totals.low}
              hint={`${LOW_STOCK} or fewer units`}
              accent="#c98500"
              icon={STAT_ICON.low}
            />
            <StatCard
              label="Inventory value"
              value={formatPrice(totals.value)}
              title={formatPrice(totals.value)}
              hint="Retail value in stock"
              accent="#c98500"
              icon={STAT_ICON.value}
              highlight
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {TABS.map((entry) => {
                const isActive = entry.key === level;
                return (
                  <button
                    key={entry.key}
                    type="button"
                    onClick={() => setLevel(entry.key)}
                    aria-pressed={isActive}
                    className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-light transition-colors ${
                      isActive
                        ? "border-white/25 bg-white/[0.06] text-cream"
                        : "border-white/10 bg-white/[0.02] text-mist hover:border-white/20 hover:text-cream"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: entry.dot }}
                    />
                    {entry.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Category dropdown */}
              {categories.length > 0 && (
                <div className="relative">
                  <label className="sr-only" htmlFor="category-filter">
                    Filter by category
                  </label>
                  <FilterDropdown
                    id="category-filter"
                    value={categoryFilter}
                    onChange={setCategoryFilter}
                    options={[
                      { value: "all", label: "All categories" },
                      ...categories.map((c) => ({
                        value: c.name,
                        label: c.name,
                      })),
                    ]}
                    placeholder="All categories"
                    variant="filter"
                  />
                </div>
              )}

              {/* Search */}
              <div className="relative">
                <label className="sr-only" htmlFor="admin-search">
                  Search the catalogue
                </label>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.5}
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-mist/50"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-4.35-4.35m2.1-5.4a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0z"
                  />
                </svg>
                <input
                  id="admin-search"
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name, code or category"
                  className="w-80 rounded-full border border-white/10 bg-white/[0.02] py-2 pl-11 pr-4 text-sm font-light text-cream placeholder-mist/50 transition-colors focus:border-sand/60 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
            <div
              className={`${GRID} border-b border-white/10 bg-white/[0.03] px-4 pt-2 pb-1`}
            >
              <span />
              <HeadCell label="Product" />
              <HeadCell label="Code" align="center" />
              <HeadCell label="Variants" align="center" />

              <HeadCell label="Category" align="center" />
              <HeadCell label="Price (Rs)" align="center" />
              <HeadCell label="Ratings" align="center" />
              <HeadCell label="Stock" align="center" />
            </div>

            {products.length === 0 && !loading ? (
              <p className="px-4 py-10 text-center text-sm font-light text-mist/70">
                No products found matching criteria.
              </p>
            ) : (
              <ul>
                {products.map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    reviewCount={reviewsByProduct.get(product.id) ?? 0}
                    highlighted={highlighted === product.id}
                    onPreviewImage={setPreviewImage}
                    onEdit={() => {
                      setEditorTab("details");
                      setEditing(product.id);
                    }}
                    onDelete={() => {
                      setDeleting(product);
                      setDeleteState({ busy: false, error: "" });
                    }}
                  />
                ))}
              </ul>
            )}

            {loading && products.length > 0 && (
              <div className="py-4 text-center text-xs font-light text-mist/60 animate-pulse">
                Loading more products...
              </div>
            )}
            <div ref={sentinelRef} className="h-1" aria-hidden="true" />
          </div>
        </>
      )}

      {editing && (
        <ProductEditor
          key={editing}
          product={editingProduct}
          hasReviews={
            editingProduct ? reviewsByProduct.get(editingProduct.id) > 0 : false
          }
          categories={categories}
          onCreate={handleCreate}
          onUpdate={handleUpdate}
          onDismiss={() => setEditing(null)}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          body="This removes the product, its variants and their photos. A product that has already been ordered cannot be deleted, set its stock to zero instead."
          confirmLabel="Delete it"
          busy={deleteState.busy}
          error={deleteState.error}
          onConfirm={handleDelete}
          onDismiss={() => setDeleting(null)}
        />
      )}

      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-[9999]  flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm cursor-zoom-out animate-fade-in"
        >
          <img
            src={previewImage}
            alt="Preview"
            loading="lazy"
            crossOrigin="anonymous"
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl transition-transform duration-200 transform scale-100 hover:scale-105"
          />
        </div>
      )}
    </AdminLayout>
  );
}
