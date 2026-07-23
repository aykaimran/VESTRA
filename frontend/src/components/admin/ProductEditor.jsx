/**
 * The one place a product is edited: details, variants, stock and photos, all
 * behind the same dialog.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { updateStock, createVariant } from "../../api/admin";
import { formatPrice } from "../../utils/format";
import { toast } from "react-toastify";
import VariantPhotos from "./VariantPhotos";

const BLANK_VARIANT = { size: "", colour: "", stock: 0 };

const BLANK_DRAFT = { ...BLANK_VARIANT, files: [] };

const MAX_PHOTOS = 5;
const ACCEPT = "image/jpeg,image/png,image/webp,image/svg+xml";
const SLOT = "relative h-24 w-20 shrink-0 overflow-hidden rounded-lg";

const FIELD =
  "w-full rounded-lg border border-white/10 bg-ink/60 px-3 py-2.5 text-sm text-cream placeholder-mist/40 transition-colors focus:border-sand/60 focus:outline-none";
const LABEL =
  "mb-1.5 block text-[0.65rem] uppercase tracking-[0.15em] text-mist/70";

function DraftPhotos({ files, onChange, label, required }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const full = files.length >= MAX_PHOTOS;

  const previews = useMemo(
    () => files.map((file) => URL.createObjectURL(file)),
    [files],
  );

  useEffect(
    () => () => previews.forEach((url) => URL.revokeObjectURL(url)),
    [previews],
  );

  const add = (file) => {
    if (!file || full) return;
    onChange([...files, file]);
  };

  return (
    <div>
      <div className="flex flex-wrap items-start gap-2">
        {previews.map((url, index) => (
          <div
            key={url}
            className={`${SLOT} group border border-white/10 bg-ink/60`}
          >
            <img src={url} alt="" className="h-full w-full object-cover" />
            {index === 0 && (
              <span className="absolute inset-x-0 bottom-0 bg-ink/80 py-0.5 text-center text-[0.55rem] uppercase tracking-[0.1em] text-cream">
                Cover
              </span>
            )}
            <button
              type="button"
              onClick={() => onChange(files.filter((_, i) => i !== index))}
              aria-label={`Remove photo ${index + 1} from ${label}`}
              className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink/80 text-xs text-mist opacity-0 transition-opacity hover:text-red-400 focus-visible:opacity-100 group-hover:opacity-100"
            >
              ×
            </button>
          </div>
        ))}

        {!full && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              add(event.dataTransfer.files[0]);
            }}
            className={`${SLOT} flex flex-col items-center justify-center gap-1 border border-dashed transition-colors ${
              dragging
                ? "border-sand bg-sand/10 text-cream"
                : files.length === 0 && required
                  ? "border-sand/50 text-sand hover:bg-white/5"
                  : "border-white/20 text-mist/70 hover:border-cream/40 hover:bg-white/5 hover:text-cream"
            }`}
          >
            <span className="text-lg leading-none">+</span>
            <span className="px-1 text-center text-[0.55rem] uppercase tracking-[0.1em]">
              {files.length === 0 ? "Cover photo" : "Add photo"}
            </span>
          </button>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          onChange={(event) => {
            add(event.target.files[0] ?? null);
            event.target.value = "";
          }}
          aria-label={`Add a photo to ${label}`}
          className="hidden"
        />
      </div>

      <p className="mt-1.5 text-xs font-light text-mist/50 tabular-nums">
        {files.length} of {MAX_PHOTOS} photos
        {required && files.length === 0 && (
          <span className="text-sand"> · at least one is required</span>
        )}
      </p>
    </div>
  );
}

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
  categories = [],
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
    categoryId: product?.categoryId ? String(product.categoryId) : "",
    price: product?.price ?? "",
    description: product?.description ?? "",
  });
  const [drafts, setDrafts] = useState([{ ...BLANK_DRAFT }]);
  const [status, setStatus] = useState({ saving: false, error: "" });

  const categoryOptions = useMemo(() => {
    if (
      !product?.categoryId ||
      categories.some((c) => c.id === product.categoryId)
    )
      return categories;
    return [
      ...categories,
      { id: product.categoryId, name: product.category ?? "Unknown category" },
    ].sort((a, b) => a.name.localeCompare(b.name));
  }, [categories, product]);

  useEffect(() => {
    firstFieldRef.current?.focus();
  }, []);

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

    if (!isEdit && drafts[0].files.length === 0) {
      setStatus({
        saving: false,
        error: "A product needs at least one photo. Add a cover photo below.",
      });
      return;
    }

    setStatus({ saving: true, error: "" });

    try {
      const payload = {
        name: values.name.trim(),
        categoryId: Number(values.categoryId),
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

      await onCreate(
        payload,
        drafts.map((v) => v.files),
      );
    } catch (err) {
      setStatus({ saving: false, error: err.message });
    }
  };

  const activeTab = isEdit ? tab : "details";

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-ink/60 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-editor-title"
        className="drawer-in flex h-full w-full max-w-xl flex-col overflow-hidden border-l border-white/10 bg-gradient-to-b from-stone/95 to-ink/95 shadow-2xl shadow-ink/50"
      >
        <header
          className={`flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-8 pt-7 ${
            isEdit ? "pb-0" : "pb-6"
          }`}
        >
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
                  {product.category} · {formatPrice(product.price)}
                </>
              ) : (
                "Details, stock and at least one photo."
              )}
            </p>

            {isEdit && (
              <nav className="mt-5 flex gap-1">
                {[
                  { key: "details", label: "Details" },
                  {
                    key: "photos",
                    label: `Stock & photos (${product.variants.length})`,
                  },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setTab(item.key)}
                    aria-current={activeTab === item.key ? "page" : undefined}
                    className={`-mb-px border-b px-4 py-3 text-sm font-light tracking-wide transition-colors ${
                      activeTab === item.key
                        ? "border-cream text-cream"
                        : "border-transparent text-mist hover:text-sand"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>
            )}
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 text-mist transition-colors hover:border-white/25 hover:bg-white/5 hover:text-cream"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              className="h-4 w-4"
            >
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            </svg>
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
                  <select
                    id="product-category"
                    value={values.categoryId}
                    onChange={set("categoryId")}
                    className={`${FIELD} cursor-pointer appearance-none`}
                    required
                  >
                    <option value="" disabled className="bg-ink text-mist">
                      {categoryOptions.length
                        ? "Choose a category"
                        : "No categories yet"}
                    </option>
                    {categoryOptions.map((category) => (
                      <option
                        key={category.id}
                        value={category.id}
                        className="bg-ink text-cream"
                      >
                        {category.name}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-xs font-light text-mist/50">
                    {categoryOptions.length ? (
                      <>
                        Managed on the{" "}
                        <Link
                          to="/admin/categories"
                          className="text-sand underline-offset-2 hover:underline"
                        >
                          categories
                        </Link>{" "}
                        screen.
                      </>
                    ) : (
                      <>
                        Add one on the{" "}
                        <Link
                          to="/admin/categories"
                          className="text-sand underline-offset-2 hover:underline"
                        >
                          categories
                        </Link>{" "}
                        screen first.
                      </>
                    )}
                  </p>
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
                        setDrafts((prev) => [...prev, { ...BLANK_DRAFT }])
                      }
                      className="text-xs font-medium text-sand transition-colors hover:text-cream"
                    >
                      + Add variant
                    </button>
                  </div>

                  <p className="mt-1.5 text-xs font-light text-mist/50">
                    Stock is counted per variant, so a product needs at least
                    one. Leave size and colour blank if the product has only one
                    form. The first variant’s photos are what the catalogue
                    shows.
                  </p>

                  <ul className="mt-3 space-y-3">
                    {drafts.map((variant, index) => (
                      <li
                        key={index}
                        className="rounded-xl border border-white/10 bg-white/[0.02] p-4"
                      >
                        <div className="grid grid-cols-[1fr_1fr_5.5rem_2rem] items-center gap-2">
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
                        </div>

                        <div className="mt-3">
                          <DraftPhotos
                            files={variant.files}
                            onChange={(files) =>
                              setDraft(index, "files", files)
                            }
                            label={`variant ${index + 1}`}
                            required={index === 0}
                          />
                        </div>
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
