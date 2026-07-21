/**
 * The admin product screen, at /admin/products: add, edit, delete, and adjust
 * stock.
 */
import { useEffect, useMemo, useState } from "react";
import {
  fetchStockOverview,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadVariantImage,
} from "../../api/admin";
import { formatPrice } from "../../utils/format";
import { toast } from "react-toastify";
import AdminLayout from "../../layouts/AdminLayout";
import ProductEditor from "./ProductEditor";
import ConfirmDialog from "./ConfirmDialog";
import StatCard from "./StatCard";

const LOW_STOCK = 5;
const GRID =
  "grid grid-cols-[3.5rem_minmax(0,2fr)_minmax(0,1fr)_7rem_5rem_6rem_7rem] items-center gap-3";

const COMPARATORS = {
  "name-asc": (a, b) => a.name.localeCompare(b.name),
  "name-desc": (a, b) => b.name.localeCompare(a.name),
  "price-desc": (a, b) => b.price - a.price,
  "price-asc": (a, b) => a.price - b.price,
  "stock-asc": (a, b) => a.stock - b.stock,
  "stock-desc": (a, b) => b.stock - a.stock,
};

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
  "border-rose-400/30 bg-rose-400/10 text-rose-300",
  "border-teal-400/30 bg-teal-400/10 text-teal-300",
];

const categoryTone = (name = "") => {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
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
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[0.65rem] font-light tabular-nums ${
        BADGE_TONES[stockLevel(stock)]
      }`}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
      />
      {stock === 0 ? "Sold out" : `${stock} in stock`}
    </span>
  );
}

const HEAD_CELL =
  "inline-flex items-center gap-1 text-[0.6rem] uppercase leading-none tracking-[0.15em]";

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

function SortHeader({ field, label, sort, onSort, align = "left" }) {
  const [active, direction] = sort.split("-");
  const isActive = active === field;

  const arrow = (
    <span
      aria-hidden="true"
      className={`inline-block w-2 shrink-0 text-center text-[0.5rem] leading-none ${
        isActive ? "" : "opacity-0"
      }`}
    >
      {direction === "asc" ? "↑" : "↓"}
    </span>
  );

  return (
    <button
      type="button"
      onClick={() =>
        onSort(`${field}-${isActive && direction === "asc" ? "desc" : "asc"}`)
      }
      aria-label={`Sort by ${label}`}
      className={`${HEAD_CELL} ${HEAD_ALIGN[align]} transition-colors hover:text-cream ${
        isActive ? "text-cream" : "text-mist/60"
      }`}
    >
      {align === "right" && arrow}
      <span>{label}</span>
      {align !== "right" && arrow}
    </button>
  );
}
function ProductRow({ product, onEdit, onDelete }) {
  const photos = product.variants.reduce((sum, v) => sum + v.images.length, 0);

  return (
    <li className="border-b border-white/5 last:border-b-0">
      <div
        role="button"
        tabIndex={0}
        onClick={onEdit}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onEdit();
          }
        }}
        aria-label={`Edit ${product.name}`}
        className={`${GRID} group cursor-pointer px-4 py-3 transition-colors hover:bg-white/[0.04] focus:bg-white/[0.04] focus:outline-none`}
      >
        <div className="h-12 w-11 overflow-hidden rounded border border-white/10 bg-stone/60">
          {product.variants[0]?.images[0] ? (
            <img
              src={product.variants[0].images[0].url}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-[0.45rem] uppercase tracking-wider text-mist/50">
              None
            </div>
          )}
        </div>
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

        <div className="min-w-0">
          <CategoryPill category={product.category} />
        </div>

        <p className="text-right text-sm font-light tabular-nums text-cream">
          {formatPrice(product.price)}
        </p>

        <p className="text-center text-xs font-light text-mist/60 tabular-nums">
          {product.variants.length} var
          {product.variants.length === 1 ? "" : "s"}
        </p>

        <p
          className={`text-center text-xs font-light tabular-nums ${
            photos === 0 ? "text-amber-300" : "text-mist/60"
          }`}
        >
          {photos === 0
            ? "No photos"
            : `${photos} photo${photos === 1 ? "" : "s"}`}
        </p>

        <div className="flex justify-center">
          <StockBadge stock={product.stock} />
        </div>

      </div>
    </li>
  );
}

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState({ loading: true, error: "" });
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("all"); // 'all' | 'low' | 'out'
  const [sort, setSort] = useState("name-asc");
  const [editing, setEditing] = useState(null); // null | 'new' | product id
  const [editorTab, setEditorTab] = useState("details");
  const [deleting, setDeleting] = useState(null);
  const [deleteState, setDeleteState] = useState({ busy: false, error: "" });

  useEffect(() => {
    let ignore = false;

    fetchStockOverview()
      .then((data) => {
        if (ignore) return;
        setProducts(data);
        setStatus({ loading: false, error: "" });
      })
      .catch((err) => {
        if (ignore) return;
        setStatus({ loading: false, error: err.message });
      });

    return () => {
      ignore = true;
    };
  }, []);

  const applyVariant = (productId, updated) =>
    setProducts((prev) =>
      prev.map((product) => {
        if (product.id !== productId) return product;
        const variants = product.variants.map((v) =>
          v.id === updated.id ? updated : v,
        );
        return {
          ...product,
          variants,
          stock: variants.reduce((sum, v) => sum + v.stock, 0),
        };
      }),
    );

  const appendVariant = (productId, created) =>
    setProducts((prev) =>
      prev.map((product) => {
        if (product.id !== productId) return product;
        const variants = [...product.variants, created];
        return {
          ...product,
          variants,
          stock: variants.reduce((sum, v) => sum + v.stock, 0),
        };
      }),
    );

  /**
   * `variantFiles[i]` holds the photos staged against `payload.variants[i]`.
   * They upload only once the product is saved, since an image is attached to
   * a variant id that does not exist before then. The backend returns the
   * variants ordered by id, which is the order they were inserted in, so the
   * two line up positionally.
   */
  const handleCreate = async (payload, variantFiles = []) => {
    const created = await createProduct(payload);

    let failed = 0;
    const variants = await Promise.all(
      created.variants.map(async (variant, index) => {
        const images = [];
        // Sequential per variant so displayOrder matches the order they were
        // picked in — the first is the cover.
        for (const [order, file] of (variantFiles[index] ?? []).entries()) {
          try {
            images.push(
              await uploadVariantImage({
                variantId: variant.id,
                displayOrder: order,
                file,
              }),
            );
          } catch {
            failed += 1;
          }
        }
        return { ...variant, images };
      }),
    );

    setProducts((prev) => [...prev, { ...created, variants }]);
    setEditorTab("photos");
    setEditing(created.id);

    // The product is saved either way, so a failed upload is a warning to
    // finish the job rather than an error that loses the work.
    if (failed) {
      toast.warning(
        `${created.name} created, but ${failed} photo${
          failed === 1 ? "" : "s"
        } failed to upload. Add them below.`,
      );
    } else {
      toast.success(`${created.name} created.`);
    }
  };

  const handleUpdate = async (id, payload) => {
    const updated = await updateProduct(id, payload);
    setProducts((prev) =>
      prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p)),
    );
    toast.success(`${updated.name} updated.`);
    setEditing(null);
  };

  const handleDelete = async () => {
    setDeleteState({ busy: true, error: "" });
    try {
      await deleteProduct(deleting.id);
      setProducts((prev) => prev.filter((p) => p.id !== deleting.id));
      toast.success(`${deleting.name} deleted.`);
      setDeleting(null);
      setDeleteState({ busy: false, error: "" });
    } catch (err) {
      setDeleteState({ busy: false, error: err.message });
    }
  };

  const totals = useMemo(
    () => ({
      products: products.length,
      low: products.filter((p) => stockLevel(p.stock) === "low").length,
      out: products.filter((p) => stockLevel(p.stock) === "out").length,
      categories: new Set(products.map((p) => p.category).filter(Boolean)).size,
      value: products.reduce((sum, p) => sum + p.price * p.stock, 0),
    }),
    [products],
  );

  const shown = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return products
      .filter((p) => {
        const matchesSearch =
          !needle ||
          p.name.toLowerCase().includes(needle) ||
          p.category.toLowerCase().includes(needle);
        return (
          matchesSearch && (level === "all" || stockLevel(p.stock) === level)
        );
      })
      .sort(COMPARATORS[sort]);
  }, [products, search, level, sort]);
  const editingProduct =
    editing && editing !== "new"
      ? products.find((p) => p.id === editing)
      : null;

  return (
    <AdminLayout
      title="Products"
      subtitle="Add, edit and restock the catalogue."
      action={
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
      }
    >
      {status.loading && (
        <div className="mt-6 space-y-2">
          {[0, 1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-14 rounded-lg border border-white/10 bg-stone/60 animate-pulse"
            />
          ))}
        </div>
      )}

      {status.error && (
        <p
          role="alert"
          className="mt-6 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
        >
          {status.error}
        </p>
      )}

      {!status.loading && !status.error && (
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
                placeholder="Search by name or category"
                className="w-64 rounded-full border border-white/10 bg-white/[0.02] py-2 pl-11 pr-4 text-sm font-light text-cream placeholder-mist/50 transition-colors focus:border-sand/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
            <div
              className={`${GRID} border-b border-white/10 bg-white/[0.03] px-4 py-2.5 text-[0.6rem] uppercase tracking-[0.15em] text-mist/60`}
            >
              <span />
              <SortHeader
                field="name"
                label="Product"
                sort={sort}
                onSort={setSort}
              />
              <HeadCell label="Category" />
              <SortHeader
                field="price"
                label="Price"
                sort={sort}
                onSort={setSort}
                align="right"
              />
              <HeadCell label="Variants" align="center" />
              <HeadCell label="Photos" align="center" />
              <SortHeader
                field="stock"
                label="Stock"
                sort={sort}
                onSort={setSort}
                align="center"
              />
              <span />
            </div>

            {shown.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm font-light text-mist/70">
                {products.length === 0
                  ? "No products yet. Use “New product” to add the first one."
                  : search.trim() || level === "all"
                    ? "No products match that search."
                    : level === "low"
                      ? "Nothing is running low."
                      : "Nothing is out of stock."}
              </p>
            ) : (
              <ul>
                {shown.map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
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
          </div>

          <p className="mt-3 text-xs font-light text-mist/40">
            Select a product to edit its details, stock and photos.
          </p>
        </>
      )}

      {editing && (
        <ProductEditor
          key={editing}
          product={editingProduct}
          initialTab={editorTab}
          onCreate={handleCreate}
          onUpdate={handleUpdate}
          onVariantChange={applyVariant}
          onVariantAdded={appendVariant}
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
    </AdminLayout>
  );
}
