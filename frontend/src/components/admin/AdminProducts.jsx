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
} from "../../api/admin";
import { formatPrice } from "../../utils/format";
import { toast } from "react-toastify";
import AdminLayout from "../../layouts/AdminLayout";
import ProductEditor from "./ProductEditor";
import ConfirmDialog from "./ConfirmDialog";

const LOW_STOCK = 5;
const GRID =
  "grid grid-cols-[3.5rem_minmax(0,2fr)_minmax(0,1fr)_7rem_5rem_6rem_9rem] items-center gap-3";

const BADGE_TONES = {
  out: "border-red-400/40 text-red-400",
  low: "border-amber-400/40 text-amber-300",
  ok: "border-white/15 text-mist",
};

function StockBadge({ stock }) {
  const tone = stock === 0 ? "out" : stock <= LOW_STOCK ? "low" : "ok";
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-1 text-center text-[0.6rem] uppercase tracking-[0.12em] tabular-nums ${BADGE_TONES[tone]}`}
    >
      {stock === 0 ? "Out" : `${stock} left`}
    </span>
  );
}

function Stat({ label, value, tone = "text-cream" }) {
  return (
    <div>
      <p className={`text-2xl font-light tabular-nums ${tone}`}>{value}</p>
      <p className="mt-0.5 text-[0.65rem] uppercase tracking-[0.15em] text-mist/60">
        {label}
      </p>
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

        <div className="flex items-center justify-end gap-2">
          <StockBadge stock={product.stock} />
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
  const [lowOnly, setLowOnly] = useState(false);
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

  const totals = useMemo(() => {
    const variants = products.flatMap((p) => p.variants);
    return {
      products: products.length,
      low: variants.filter((v) => v.stock > 0 && v.stock <= LOW_STOCK).length,
      out: variants.filter((v) => v.stock === 0).length,
    };
  }, [products]);

  const shown = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesSearch =
        !needle ||
        p.name.toLowerCase().includes(needle) ||
        p.category.toLowerCase().includes(needle);
      return (
        matchesSearch &&
        (!lowOnly || p.variants.some((v) => v.stock <= LOW_STOCK))
      );
    });
  }, [products, search, lowOnly]);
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
            <div className="flex gap-10">
              <Stat label="Products" value={totals.products} />
              <Stat
                label="Running low"
                value={totals.low}
                tone={totals.low ? "text-amber-300" : "text-cream"}
              />
              <Stat
                label="Out of stock"
                value={totals.out}
                tone={totals.out ? "text-red-400" : "text-cream"}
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
              <button
                type="button"
                onClick={() => setLowOnly((prev) => !prev)}
                aria-pressed={lowOnly}
                className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition-all ${
                  lowOnly
                    ? "border-cream bg-cream text-ink"
                    : "border-white/15 text-sand hover:border-cream/40 hover:bg-white/5"
                }`}
              >
                Running low
              </button>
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
              <span className="text-right">Stock</span>
            </div>

            {shown.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm font-light text-mist/70">
                {products.length === 0
                  ? "No products yet. Use “New product” to add the first one."
                  : "No products match that search."}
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
