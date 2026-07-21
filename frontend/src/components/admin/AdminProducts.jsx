/**
 * The admin product screen, at /admin/products: add, edit, delete, and adjust
 * stock.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import {
  fetchStockOverview,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../../api/admin";
import { formatPrice } from "../../utils/format";
import { toast } from "react-toastify";
import AdminLayout from "../../layouts/AdminLayout";
import ProductEditor from "./ProductEditor";
import ConfirmDialog from "./ConfirmDialog";

const LOW_STOCK = 5;
const GRID =
  "grid grid-cols-[3.5rem_minmax(0,2fr)_minmax(0,1fr)_7rem_5rem_6rem_6.5rem_5rem] items-center gap-3";

const SORTS = [
  { value: "name-asc", label: "Name A–Z" },
  { value: "name-desc", label: "Name Z–A" },
  { value: "price-desc", label: "Price, high to low" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "stock-asc", label: "Stock, low to high" },
  { value: "stock-desc", label: "Stock, high to low" },
];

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

const BADGE_TONES = {
  out: "border-red-400/40 bg-red-400/10 text-red-400",
  low: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  ok: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
};

function StockBadge({ stock }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-1 text-center text-[0.6rem] uppercase tracking-[0.12em] tabular-nums ${
        BADGE_TONES[stockLevel(stock)]
      }`}
    >
      {stock === 0 ? "Out" : `${stock} left`}
    </span>
  );
}

function SortIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      className="h-4 w-4 shrink-0"
    >
      <line x1="4" y1="7" x2="20" y2="7" />
      <line x1="4" y1="12" x2="15" y2="12" />
      <line x1="4" y1="17" x2="10" y2="17" />
    </svg>
  );
}

const STAT_TONES = {
  all: {
    value: "text-cream",
    active: "border-cream/60 bg-cream/[0.07]",
    dot: "bg-cream/70",
  },
  low: {
    value: "text-amber-300",
    active: "border-amber-400/60 bg-amber-400/[0.07]",
    dot: "bg-amber-300",
  },
  out: {
    value: "text-red-400",
    active: "border-red-400/60 bg-red-400/[0.07]",
    dot: "bg-red-400",
  },
};

function StatTile({ label, value, tone, active, onClick }) {
  const tones = STAT_TONES[tone];
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-2xl border px-5 py-4 text-left transition-all focus:outline-none focus-visible:border-cream/60 ${
        active
          ? tones.active
          : "border-white/10 bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.05]"
      }`}
    >
      <p
        className={`text-2xl font-light tabular-nums ${
          value ? tones.value : "text-cream"
        }`}
      >
        {value}
      </p>
      <span className="mt-1 flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${tones.dot}`}
        />
        <span className="text-[0.65rem] uppercase tracking-[0.15em] text-mist/60">
          {label}
        </span>
      </span>
    </button>
  );
}

function SortMenu({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const active = SORTS.find((sort) => sort.value === value);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event) => {
      if (!wrapRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-all ${
          open
            ? "border-cream/50 bg-white/5 text-cream"
            : "border-white/15 text-sand hover:border-cream/40 hover:bg-white/5"
        }`}
      >
        <SortIcon />
        {active.label}
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label="Sort products"
          className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-xl border border-white/10 bg-stone shadow-xl shadow-black/40"
        >
          {SORTS.map((sort) => (
            <li key={sort.value}>
              <button
                type="button"
                role="option"
                aria-selected={sort.value === value}
                onClick={() => {
                  onChange(sort.value);
                  setOpen(false);
                }}
                className={`w-full px-4 py-2.5 text-left text-sm font-light transition-colors ${
                  sort.value === value
                    ? "bg-white/10 text-cream"
                    : "text-mist hover:bg-white/5 hover:text-cream"
                }`}
              >
                {sort.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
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

        <p
          className="truncate text-xs font-light text-mist/70"
          title={product.category}
        >
          {product.category}
        </p>

        <p className="text-right text-sm font-light tabular-nums text-sand">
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

        <div className="flex justify-end">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            aria-label={`Delete ${product.name}`}
            className="rounded-lg border border-white/15 px-2.5 py-1 text-xs font-medium text-mist transition-all hover:border-red-400/40 hover:text-red-400"
          >
            Delete
          </button>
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

  /** Appends a newly added variant, re-deriving the product's total with it. */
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

  const handleCreate = async (payload) => {
    const created = await createProduct(payload);
    setProducts((prev) => [...prev, created]);
    setEditorTab("photos");
    setEditing(created.id);
    toast.success(`${created.name} created. Add its photos next.`);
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
          <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
            {/* Each tile doubles as its own filter; clicking the active one
                clears back to the full catalogue. */}
            <div className="grid grid-cols-3 gap-3">
              <StatTile
                label="Products"
                value={totals.products}
                tone="all"
                active={level === "all"}
                onClick={() => setLevel("all")}
              />
              <StatTile
                label="Running low"
                value={totals.low}
                tone="low"
                active={level === "low"}
                onClick={() =>
                  setLevel((prev) => (prev === "low" ? "all" : "low"))
                }
              />
              <StatTile
                label="Out of stock"
                value={totals.out}
                tone="out"
                active={level === "out"}
                onClick={() =>
                  setLevel((prev) => (prev === "out" ? "all" : "out"))
                }
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="sr-only" htmlFor="admin-search">
                Search the catalogue
              </label>
              <input
                id="admin-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or category"
                className="w-64 rounded-xl border border-white/10 bg-ink/60 px-4 py-2.5 text-sm text-cream placeholder-mist/60 transition-colors focus:border-sand/60 focus:outline-none"
              />
              <SortMenu value={sort} onChange={setSort} />
            </div>
          </div>

          <div className="mt-6 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
            <div
              className={`${GRID} border-b border-white/10 bg-white/[0.03] px-4 py-2.5 text-[0.6rem] uppercase tracking-[0.15em] text-mist/60`}
            >
              <span />
              <span>Product</span>
              <span>Category</span>
              <span className="text-right">Price</span>
              <span className="text-center">Variants</span>
              <span className="text-center">Photos</span>
              <span className="text-center">Stock</span>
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
