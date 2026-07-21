/**
 * The one place a product is edited: details, variants, stock and photos, all
 * behind the same dialog.
 */
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { updateStock, createVariant } from "../../api/admin";
import { formatPrice } from "../../utils/format";
import { toast } from "react-toastify";
import VariantPhotos from "./VariantPhotos";

const BLANK_VARIANT = { size: "", colour: "", stock: 0 };

const FIELD =
  "w-full rounded-lg border border-white/10 bg-ink/60 px-3 py-2.5 text-sm text-cream placeholder-mist/40 transition-colors focus:border-sand/60 focus:outline-none";
const LABEL =
  "mb-1.5 block text-[0.65rem] uppercase tracking-[0.15em] text-mist/70";

const variantLabel = (variant) =>
  [variant.colour, variant.size].filter(Boolean).join(" · ") ||
  "Single variant";
function VariantCard({ variant, productId, onVariantChange }) {
  const [value, setValue] = useState(variant.stock);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const label = variantLabel(variant);
  const dirty = String(value) !== String(variant.stock);
  const valid = value !== "" && Number(value) >= 0;

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const updated = await updateStock(variant.id, { stock: Number(value) });
      onVariantChange(productId, { ...variant, stock: updated.stock });
      toast.success(`${label} is now ${updated.stock} in stock.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <li className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-light text-cream">{label}</p>
          <p className="mt-0.5 text-xs font-light text-mist/50">
            {variant.stock === 0 ? "Out of stock" : `${variant.stock} in stock`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className={`${LABEL} mb-0`} htmlFor={`stock-${variant.id}`}>
            Stock
          </label>
          <input
            id={`stock-${variant.id}`}
            type="number"
            min="0"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              setError("");
            }}
            className={`${FIELD} w-24 py-1.5 tabular-nums`}
          />
          <button
            type="button"
            onClick={save}
            disabled={!dirty || !valid || saving}
            className="rounded-lg bg-cream px-3 py-2 text-xs font-medium text-ink transition-all hover:bg-sand disabled:cursor-not-allowed disabled:opacity-30"
          >
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>

      <div className="mt-4">
        <VariantPhotos
          variant={variant}
          label={label}
          onImageAdded={(image) => {
            onVariantChange(productId, {
              ...variant,
              images: [...variant.images, image].sort(
                (a, b) => a.displayOrder - b.displayOrder,
              ),
            });
            toast.success("Photo added.");
          }}
        />
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs font-light text-red-400">
          {error}
        </p>
      )}
    </li>
  );
}

/**
 * Adds a variant to a product that already exists — a colourway or size that
 * only appeared later. Collapsed until asked for, so the variants themselves
 * stay the thing the tab is about.
 */
function AddVariant({ productId, onVariantAdded }) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState({ ...BLANK_VARIANT });
  const [status, setStatus] = useState({ saving: false, error: "" });

  const set = (field) => (event) => {
    setValues((prev) => ({ ...prev, [field]: event.target.value }));
    setStatus((prev) => (prev.error ? { ...prev, error: "" } : prev));
  };

  const close = () => {
    setOpen(false);
    setValues({ ...BLANK_VARIANT });
    setStatus({ saving: false, error: "" });
  };

  const submit = async () => {
    setStatus({ saving: true, error: "" });
    try {
      const created = await createVariant(productId, {
        size: values.size.trim(),
        colour: values.colour.trim(),
        stock: Number(values.stock) || 0,
      });
      onVariantAdded(productId, { ...created, images: created.images ?? [] });
      toast.success(`${variantLabel(created)} added.`);
      close();
    } catch (err) {
      setStatus({ saving: false, error: err.message });
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-3 w-full rounded-xl border border-dashed border-white/20 px-4 py-3 text-sm font-light text-mist transition-all hover:border-cream/40 hover:bg-white/5 hover:text-cream"
      >
        + Add variant
      </button>
    );
  }

  return (
    <div className="mt-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <p className="text-[0.65rem] uppercase tracking-[0.15em] text-mist/70">
        New variant
      </p>
      <p className="mt-1.5 text-xs font-light text-mist/50">
        Leave size and colour blank if the product is sold in one form. Photos
        are added once it exists.
      </p>

      <div className="mt-3 grid grid-cols-[1fr_1fr_5.5rem] gap-2">
        <input
          value={values.size}
          onChange={set("size")}
          placeholder="Size"
          aria-label="New variant size"
          className={FIELD}
        />
        <input
          value={values.colour}
          onChange={set("colour")}
          placeholder="Colour"
          aria-label="New variant colour"
          className={FIELD}
        />
        <input
          type="number"
          min="0"
          value={values.stock}
          onChange={set("stock")}
          placeholder="Stock"
          aria-label="New variant stock"
          className={`${FIELD} tabular-nums`}
        />
      </div>

      {status.error && (
        <p role="alert" className="mt-2 text-xs font-light text-red-400">
          {status.error}
        </p>
      )}

      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={close}
          className="rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-mist transition-all hover:border-cream/40 hover:bg-white/5 hover:text-cream"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={submit}
          disabled={status.saving}
          className="rounded-lg bg-cream px-4 py-2 text-xs font-medium text-ink transition-all hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
        >
          {status.saving ? "Adding…" : "Add variant"}
        </button>
      </div>
    </div>
  );
}

export default function ProductEditor({
  product,
  initialTab = "details",
  onCreate,
  onUpdate,
  onVariantChange,
  onVariantAdded,
  onDismiss,
}) {
  const isEdit = Boolean(product);
  const firstFieldRef = useRef(null);
  const [tab, setTab] = useState(initialTab);

  const [values, setValues] = useState({
    name: product?.name ?? "",
    category: product?.category ?? "",
    price: product?.price ?? "",
    description: product?.description ?? "",
  });
  const [drafts, setDrafts] = useState([{ ...BLANK_VARIANT }]);
  const [status, setStatus] = useState({ saving: false, error: "" });

  useEffect(() => {
    firstFieldRef.current?.focus();
  }, []);

  // The page behind keeps its own scrollbar otherwise, stacked next to the
  // dialog's — and scrolling over the backdrop moves the list underneath, which
  // reads as the dialog having come unstuck.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const set = (field) => (event) => {
    setValues((prev) => ({ ...prev, [field]: event.target.value }));
    setStatus((prev) => (prev.error ? { ...prev, error: "" } : prev));
  };

  const setDraft = (index, field, value) =>
    setDrafts((prev) =>
      prev.map((v, i) => (i === index ? { ...v, [field]: value } : v)),
    );

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus({ saving: true, error: "" });

    try {
      const payload = {
        name: values.name.trim(),
        category: values.category.trim(),
        price: Number(values.price),
        description: values.description.trim(),
      };

      if (isEdit) {
        await onUpdate(product.id, payload);
        setStatus({ saving: false, error: "" });
        return;
      }

      payload.variants = drafts.map((v) => ({
        size: v.size.trim(),
        colour: v.colour.trim(),
        stock: Number(v.stock) || 0,
      }));
      await onCreate(payload);
    } catch (err) {
      setStatus({ saving: false, error: err.message });
    }
  };

  const photosDisabled = !isEdit;
  const activeTab = photosDisabled ? "details" : tab;

  return (
    // One scroll region only: the backdrop does not scroll, the dialog is
    // capped to the viewport, and the tab body inside it is what overflows.
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/80 p-4 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-editor-title"
        className="flex max-h-[calc(100vh-2rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-stone/95 to-ink/95 shadow-2xl shadow-ink/50"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-8 pt-7 pb-0">
          <div className="min-w-0">
            <h2
              id="product-editor-title"
              className="truncate text-xl font-light text-cream"
            >
              {isEdit ? product.name : "New product"}
            </h2>
            <p className="mt-1 text-sm font-light text-mist/60">
              {isEdit ? (
                <>
                  {product.category} · {formatPrice(product.price)} ·{" "}
                  <Link
                    to={`/products/${product.id}`}
                    className="text-sand transition-colors hover:text-cream"
                  >
                    View in store
                  </Link>
                </>
              ) : (
                "Fill in the details, then add photos once it exists."
              )}
            </p>

            <nav className="mt-5 flex gap-1">
              {[
                { key: "details", label: "Details" },
                {
                  key: "photos",
                  label: isEdit
                    ? `Stock & photos (${product.variants.length})`
                    : "Stock & photos",
                },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setTab(item.key)}
                  disabled={item.key === "photos" && photosDisabled}
                  aria-current={activeTab === item.key ? "page" : undefined}
                  title={
                    item.key === "photos" && photosDisabled
                      ? "Create the product first — photos attach to its variants."
                      : undefined
                  }
                  className={`-mb-px border-b px-4 py-3 text-sm font-light tracking-wide transition-colors disabled:cursor-not-allowed disabled:text-mist/30 ${
                    activeTab === item.key
                      ? "border-cream text-cream"
                      : "border-transparent text-mist hover:text-sand"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close"
            className="-mr-2 shrink-0 rounded-lg px-2.5 py-1 text-lg text-mist transition-colors hover:bg-white/5 hover:text-cream"
          >
            ×
          </button>
        </header>

        {activeTab === "details" ? (
          <form
            onSubmit={handleSubmit}
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="min-h-0 flex-1 overflow-y-auto px-8 py-7">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className={LABEL} htmlFor="product-name">
                    Name
                  </label>
                  <input
                    id="product-name"
                    ref={firstFieldRef}
                    value={values.name}
                    onChange={set("name")}
                    placeholder="Ivory Chanderi 2-Piece Suit"
                    className={FIELD}
                    required
                  />
                </div>

                <div>
                  <label className={LABEL} htmlFor="product-category">
                    Category
                  </label>
                  <input
                    id="product-category"
                    value={values.category}
                    onChange={set("category")}
                    placeholder="Unstitched Suits"
                    className={FIELD}
                    required
                  />
                </div>

                <div>
                  <label className={LABEL} htmlFor="product-price">
                    Price (PKR)
                  </label>
                  <input
                    id="product-price"
                    type="number"
                    min="1"
                    step="0.01"
                    value={values.price}
                    onChange={set("price")}
                    placeholder="8500"
                    className={`${FIELD} tabular-nums`}
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={LABEL} htmlFor="product-description">
                    Description
                  </label>
                  <textarea
                    id="product-description"
                    rows={3}
                    value={values.description}
                    onChange={set("description")}
                    placeholder="Optional"
                    className={`${FIELD} resize-y`}
                  />
                </div>
              </div>

              {!isEdit && (
                <div className="mt-7 border-t border-white/10 pt-6">
                  <div className="flex items-center justify-between">
                    <p className="text-[0.65rem] uppercase tracking-[0.15em] text-mist/70">
                      Variants
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setDrafts((prev) => [...prev, { ...BLANK_VARIANT }])
                      }
                      className="text-xs font-medium text-sand transition-colors hover:text-cream"
                    >
                      + Add variant
                    </button>
                  </div>

                  <p className="mt-1.5 text-xs font-light text-mist/50">
                    Stock is counted per variant, so a product needs at least
                    one. Leave size and colour blank if the product has only one
                    form.
                  </p>

                  <ul className="mt-3 space-y-2">
                    {drafts.map((variant, index) => (
                      <li
                        key={index}
                        className="grid grid-cols-[1fr_1fr_5.5rem_2rem] items-center gap-2"
                      >
                        <input
                          value={variant.size}
                          onChange={(e) =>
                            setDraft(index, "size", e.target.value)
                          }
                          placeholder="Size"
                          aria-label={`Variant ${index + 1} size`}
                          className={FIELD}
                        />
                        <input
                          value={variant.colour}
                          onChange={(e) =>
                            setDraft(index, "colour", e.target.value)
                          }
                          placeholder="Colour"
                          aria-label={`Variant ${index + 1} colour`}
                          className={FIELD}
                        />
                        <input
                          type="number"
                          min="0"
                          value={variant.stock}
                          onChange={(e) =>
                            setDraft(index, "stock", e.target.value)
                          }
                          placeholder="Stock"
                          aria-label={`Variant ${index + 1} stock`}
                          className={`${FIELD} tabular-nums`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDrafts((prev) =>
                              prev.filter((_, i) => i !== index),
                            )
                          }
                          disabled={drafts.length === 1}
                          aria-label={`Remove variant ${index + 1}`}
                          className="justify-self-center text-mist/60 transition-colors hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          ×
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {status.error && (
                <p
                  role="alert"
                  className="mt-5 rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-2.5 text-sm font-light text-red-400"
                >
                  {status.error}
                </p>
              )}
            </div>

            <footer className="flex shrink-0 flex-col-reverse gap-3 border-t border-white/10 bg-ink/40 px-8 py-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onDismiss}
                className="rounded-xl border border-white/15 px-6 py-2.5 text-sm font-medium text-mist transition-all hover:border-cream/40 hover:bg-white/5 hover:text-cream"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={status.saving}
                className="rounded-xl bg-cream px-6 py-2.5 text-sm font-medium tracking-wide text-ink transition-all hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
              >
                {status.saving
                  ? "Saving…"
                  : isEdit
                    ? "Save changes"
                    : "Create product"}
              </button>
            </footer>
          </form>
        ) : (
          <>
            <div className="min-h-0 flex-1 overflow-y-auto px-8 py-7">
              <p className="text-xs font-light text-mist/50">
                Stock and photos save as you go, there is nothing to submit
                here.
              </p>

              {product.variants.length === 0 ? (
                <p className="mt-4 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-8 text-center text-sm font-light text-mist/60">
                  This product has no variants yet. Add one below to give it
                  stock.
                </p>
              ) : (
                <ul className="mt-4 space-y-3">
                  {product.variants.map((variant) => (
                    <VariantCard
                      key={variant.id}
                      variant={variant}
                      productId={product.id}
                      onVariantChange={onVariantChange}
                    />
                  ))}
                </ul>
              )}

              <AddVariant
                productId={product.id}
                onVariantAdded={onVariantAdded}
              />
            </div>

            <footer className="flex shrink-0 justify-end border-t border-white/10 bg-ink/40 px-8 py-5">
              <button
                type="button"
                onClick={onDismiss}
                className="rounded-xl bg-cream px-6 py-2.5 text-sm font-medium tracking-wide text-ink transition-all hover:bg-sand"
              >
                Done
              </button>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}
