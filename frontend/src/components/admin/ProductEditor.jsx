/**
 * The one place a product is created or edited: details, variants, stock and photos, all
 * behind the same dialog with no tabs, matching the unified design.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { formatPrice } from "../../utils/format";
import FilterDropdown from "./shared/FilterDropdown";
import { generateDescription } from "../../api/admin";

const MAX_AMOUNT = 100000;

const validateNumberInput = (value, options = {}) => {
  const { min = 0, max = MAX_AMOUNT, allowDecimal = true } = options;
  if (value === "") return "";

  const regex = allowDecimal ? /^\d*\.?\d*$/ : /^\d*$/;
  if (!regex.test(value)) return null;

  const numValue = Number(value);

  if (isNaN(numValue)) return null;
  if (numValue < min) return String(min);
  if (numValue > max) return String(max);

  return value;
};

const createNumberHandler = (setField, options = {}) => {
  const { min = 0, max = MAX_AMOUNT, allowDecimal = true } = options;

  return (e) => {
    const val = e.target.value;
    const validated = validateNumberInput(val, { min, max, allowDecimal });
    if (validated !== null) {
      setField(validated);
    }
  };
};

const formatNumberOnBlur = (setField, options = {}) => {
  const { min = 0, max = MAX_AMOUNT, allowDecimal = true } = options;

  return (e) => {
    const val = e.target.value;
    if (val !== "") {
      const num = Number(val);
      if (!isNaN(num) && num >= min && num <= max) {
        const formatted = allowDecimal ? String(num) : String(Math.floor(num));
        setField(formatted);
      } else if (num < min) {
        setField(String(min));
      } else if (num > max) {
        setField(String(max));
      }
    }
  };
};

const BLANK_VARIANT = { size: "", colour: "", stock: 0 };
const MAX_PHOTOS = 5;
const MAX_TAGS = 4;
const ACCEPT = "image/jpeg,image/png,image/webp,image/svg+xml";
const SLOT = "relative h-24 w-20 shrink-0 overflow-hidden rounded-lg";
const SIZE_OPTIONS = ["", "S", "M", "L"];

const FIELD =
  "w-full rounded-lg border border-white/10 bg-ink/60 px-3 py-2.5 text-sm text-cream placeholder-mist/40 transition-colors focus:border-sand/60 focus:outline-none disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-ink/40 autofill:bg-ink/60 autofill:text-cream";
const LABEL =
  "mb-1.5 block text-[0.65rem] uppercase tracking-[0.15em] text-mist/70";

const TAG_COLORS = [
  "bg-amber-400/15 border-amber-400/30 text-amber-300",
  "bg-sky-400/15 border-sky-400/30 text-sky-300",
  "bg-violet-400/15 border-violet-400/30 text-violet-300",
  "bg-emerald-400/15 border-emerald-400/30 text-emerald-300",
  "bg-rose-400/15 border-rose-400/30 text-rose-300",
  "bg-teal-400/15 border-teal-400/30 text-teal-300",
];
const tagColor = (tag) => {
  let h = 0;
  for (let i = 0; i < tag.length; i++) h = (h * 31 + tag.charCodeAt(i)) >>> 0;
  return TAG_COLORS[h % TAG_COLORS.length];
};

function TagsInput({ tags, onChange }) {
  const [input, setInput] = useState("");
  const [duplicate, setDuplicate] = useState(false);
  const inputRef = useRef(null);
  const full = tags.length >= MAX_TAGS;

  const addTag = () => {
    const trimmed = input.trim();
    if (!trimmed || full) { setInput(""); return; }
    if (tags.some((t) => t.toLowerCase() === trimmed.toLowerCase())) {
      setDuplicate(true);
      setTimeout(() => setDuplicate(false), 2000);
      return;
    }
    onChange([...tags, trimmed]);
    setInput("");
  };

  const removeTag = (index) => onChange(tags.filter((_, i) => i !== index));

  return (
    <div className="sm:col-span-2">
      <div className="mb-1.5 flex items-center justify-between">
        <label
          className={LABEL}
          htmlFor="product-tags"
          style={{ marginBottom: 0 }}
        >
          Feature tags{" "}
          <span className="normal-case tracking-normal text-mist/40">
            {tags.length}/{MAX_TAGS}
          </span>
        </label>
      </div>

      <div className="relative flex items-center">
        <input
          id="product-tags"
          ref={inputRef}
          value={input}
          onChange={(e) => { setInput(e.target.value); if (duplicate) setDuplicate(false); }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addTag();
            }
          }}
          disabled={full}
          placeholder={
            full
              ? `Maximum ${MAX_TAGS} tags`
              : "Type a feature, e.g. Muslin, then press Enter"
          }
          className={`${FIELD} pr-20 disabled:opacity-50 ${
            duplicate ? "ring-1 ring-red-500/70 border-red-500/50" : ""
          }`}
        />
        {duplicate && (
          <span className="absolute right-3 text-[0.65rem] font-medium text-red-400 pointer-events-none">
            Already added
          </span>
        )}
      </div>

      {tags.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {tags.map((tag, i) => (
            <span
              key={tag}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-light ${tagColor(tag)}`}
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
              />
              {tag}
              <button
                type="button"
                onClick={() => removeTag(i)}
                aria-label={`Remove tag ${tag}`}
                className="ml-0.5 opacity-60 transition-opacity hover:opacity-100"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function SizeSelect({ value, onChange, placeholder, ariaLabel }) {
  const options = [
    { value: "", label: placeholder || "Select size" },
    ...SIZE_OPTIONS.filter((opt) => opt !== "").map((size) => ({
      value: size,
      label: size,
    })),
  ];
  return (
    <FilterDropdown
      value={value}
      onChange={onChange}
      options={options}
      placeholder={placeholder || "Select size"}
      ariaLabel={ariaLabel}
      variant="form"
    />
  );
}

function VariantPhotosUnified({ images, files, onChange, label, required }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  const totalPhotosCount = images.length + files.length;
  const full = totalPhotosCount >= MAX_PHOTOS;

  const previews = useMemo(() => {
    return [
      ...images.map((img) => ({ type: "existing", url: img.url, data: img })),
      ...files.map((file) => ({
        type: "new",
        url: URL.createObjectURL(file),
        data: file,
      })),
    ];
  }, [images, files]);

  useEffect(() => {
    return () => {
      previews.forEach((p) => {
        if (p.type === "new") {
          URL.revokeObjectURL(p.url);
        }
      });
    };
  }, [previews]);

  const reorderPhotos = (reorderedPreviews) => {
    const newImages = [];
    const newFiles = [];

    reorderedPreviews.forEach((preview) => {
      if (preview.type === "existing") {
        newImages.push(preview.data);
      } else {
        newFiles.push(preview.data);
      }
    });

    onChange({
      images: newImages,
      files: newFiles,
    });
  };

  const handleDragStart = (e, index) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = "move";
    // Add a small delay to allow the drag image to render
    setTimeout(() => {
      e.currentTarget.classList.add("opacity-50");
    }, 0);
  };

  const handleDragEnd = (e) => {
    setDraggedIndex(null);
    setDragOverIndex(null);
    e.currentTarget.classList.remove("opacity-50");
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e, dropIndex) => {
    e.preventDefault();
    const dragIndex = draggedIndex;

    if (dragIndex === null || dragIndex === dropIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }

    const newPreviews = [...previews];
    const [removed] = newPreviews.splice(dragIndex, 1);
    newPreviews.splice(dropIndex, 0, removed);

    reorderPhotos(newPreviews);
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnter = (index) => {
    setDragOverIndex(index);
  };

  const addFile = (file) => {
    if (!file || full) return;
    onChange({
      images,
      files: [...files, file],
    });
  };

  const removePhoto = (index) => {
    const preview = previews[index];
    if (preview.type === "existing") {
      onChange({
        images: images.filter((img) => img !== preview.data),
        files,
      });
    } else {
      onChange({
        images,
        files: files.filter((f) => f !== preview.data),
      });
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-start gap-2">
        {previews.map((preview, index) => (
          <div
            key={`${preview.url}-${index}`}
            draggable={true}
            onDragStart={(e) => handleDragStart(e, index)}
            onDragEnd={handleDragEnd}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, index)}
            onDragEnter={() => handleDragEnter(index)}
            className={`${SLOT} group border border-white/10 bg-ink/60 transition-all duration-200 ${
              dragOverIndex === index &&
              draggedIndex !== null &&
              draggedIndex !== index
                ? "border-sand border-2 scale-105 shadow-lg shadow-sand/20"
                : ""
            } ${draggedIndex === index ? "opacity-50" : ""}`}
          >
            <img
              src={preview.url}
              alt=""
              crossOrigin="anonymous"
              className="h-full w-full object-cover cursor-grab active:cursor-grabbing hover:opacity-90"
              onClick={() => setPreviewImage(preview.url)}
              draggable={false}
            />
            {index === 0 && (
              <span className="absolute inset-x-0 bottom-0 bg-amber-400/80 py-0.5 text-center text-[0.5rem] font-semibold uppercase tracking-[0.1em] text-ink">
                Cover
              </span>
            )}
            <button
              type="button"
              onClick={() => removePhoto(index)}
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
              addFile(event.dataTransfer.files[0]);
            }}
            className={`${SLOT} flex flex-col items-center justify-center gap-1 border border-dashed transition-colors ${
              dragging
                ? "border-sand bg-sand/10 text-cream"
                : totalPhotosCount === 0 && required
                  ? "border-sand/50 text-sand hover:bg-white/5"
                  : "border-white/20 text-mist/70 hover:border-cream/40 hover:bg-white/5 hover:text-cream"
            }`}
          >
            <span className="text-lg leading-none">+</span>
            <span className="px-1 text-center text-[0.55rem] uppercase tracking-[0.1em]">
              {totalPhotosCount === 0 ? "Cover photo" : "Add photo"}
            </span>
          </button>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          onChange={(event) => {
            addFile(event.target.files[0] ?? null);
            event.target.value = "";
          }}
          aria-label={`Add a photo to ${label}`}
          className="hidden"
        />
      </div>

      <p className="mt-1.5 text-xs font-light text-mist/50 tabular-nums">
        {totalPhotosCount} of {MAX_PHOTOS} photos
        {required && totalPhotosCount === 0 && (
          <p className="mt-1.5 text-xs font-light text-red-400">
            Please attach at least one photo for the {label}
          </p>
        )}
      </p>

      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm cursor-zoom-out animate-fade-in"
        >
          <img
            src={previewImage}
            alt="Preview"
            crossOrigin="anonymous"
            className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl transition-transform duration-200 transform scale-100 hover:scale-105"
          />
        </div>
      )}
    </div>
  );
}

export default function ProductEditor({
  product,
  categories = [],
  onCreate,
  onUpdate,
  onDismiss,
  hasReviews,
}) {
  const isEdit = Boolean(product);
  const navigate = useNavigate();
  const firstFieldRef = useRef(null);

  const [values, setValues] = useState({
    code: product?.code ?? "",
    name: product?.name ?? "",
    categoryId: product?.categoryId ? String(product.categoryId) : "",
    price: product?.price ?? "",
    description: product?.description ?? "",
  });

  const [tags, setTags] = useState(() => product?.details?.tags ?? []);

  const [variants, setVariants] = useState(() => {
    if (isEdit && product.variants?.length) {
      return product.variants.map((v) => ({
        id: v.id,
        size: v.size ?? "",
        colour: v.colour ?? "",
        stock: v.stock ?? 0,
        images: v.images ?? [],
        files: [],
      }));
    }
    return [
      { id: "temp-0", size: "", colour: "", stock: 0, images: [], files: [] },
    ];
  });
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [hasGenerated, setHasGenerated] = useState(false);

  const checkForUnsavedChanges = () => {
    const codeChanged = values.code.trim() !== (product?.code ?? "");
    const nameChanged = values.name.trim() !== (product?.name ?? "");
    const categoryChanged =
      Number(values.categoryId) !== (product?.categoryId ?? "");
    const priceChanged = Number(values.price) !== (product?.price ?? "");
    const descriptionChanged =
      values.description.trim() !== (product?.description ?? "");

    const originalTags = product?.details?.tags ?? [];
    const tagsChanged = JSON.stringify(tags) !== JSON.stringify(originalTags);

    if (isEdit) {
      const originalVariants = product.variants ?? [];
      const currentVariants = variants;

      const variantsChanged =
        JSON.stringify(
          currentVariants.map((v) => ({
            size: v.size,
            colour: v.colour,
            stock: v.stock,
            images: v.images,
          })),
        ) !==
        JSON.stringify(
          originalVariants.map((v) => ({
            size: v.size,
            colour: v.colour,
            stock: v.stock,
            images: v.images,
          })),
        );

      return (
        codeChanged ||
        nameChanged ||
        categoryChanged ||
        priceChanged ||
        descriptionChanged ||
        tagsChanged ||
        variantsChanged
      );
    }

    return (
      values.code.trim() !== "" ||
      values.name.trim() !== "" ||
      values.categoryId !== "" ||
      values.price !== "" ||
      values.description.trim() !== "" ||
      tags.length > 0 ||
      variants.some(
        (v) => v.size || v.colour || v.stock > 0 || v.files.length > 0,
      )
    );
  };
  useEffect(() => {
    setHasUnsavedChanges(checkForUnsavedChanges());
  }, [values, tags, variants]);

  const [deletedVariantIds, setDeletedVariantIds] = useState([]);
  const [status, setStatus] = useState({ saving: false, error: "" });
  const [isClosing, setIsClosing] = useState(false);

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(onDismiss, 280);
  };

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

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const set = (field) => (event) => {
    setValues((prev) => ({ ...prev, [field]: event.target.value }));
    setStatus((prev) => (prev.error ? { ...prev, error: "" } : prev));
  };

  const handleVariantChange = (index, field, value) => {
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, [field]: value } : v)),
    );
  };

  const handlePhotosChange = (index, { images, files }) => {
    setVariants((prev) =>
      prev.map((v, i) => (i === index ? { ...v, images, files } : v)),
    );
  };

  const handleGenerateDescription = async () => {
    if (!values.name.trim()) {
      toast.error("Please enter a product name first");
      return;
    }

    setGenerating(true);
    try {
      const description = await generateDescription({
        name: values.name.trim(),
        categoryId: values.categoryId ? Number(values.categoryId) : null,
        price: Number(values.price) || 0,
        tags: tags,
        variants: variants.map((v) => ({
          size: v.size || null,
          colour: v.colour || null,
          stock: v.stock || 0,
        })),
      });

      setValues((prev) => ({ ...prev, description }));
      setHasGenerated(true);
      toast.success("Description generated successfully!");
    } catch (error) {
      const errorMessage = error.message || "Failed to generate description";

      if (
        errorMessage.includes("quota") ||
        errorMessage.includes("rate limit") ||
        errorMessage.includes("exceeded") ||
        errorMessage.includes("RESOURCE_EXHAUSTED") ||
        errorMessage.toLowerCase().includes("quota")
      ) {
        console.error("AI Quota Error:", errorMessage);
        toast.error(
          "AI service is currently unavailable. Please try again later.",
        );
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setGenerating(false);
    }
  };

  const addVariant = () => {
    if (variants.length === 0) {
      setVariants((prev) => [
        ...prev,
        {
          id: "temp-" + Date.now(),
          size: "",
          colour: "",
          stock: 0,
          images: [],
          files: [],
        },
      ]);
      return;
    }

    const lastVariant = variants[variants.length - 1];

    const isEmpty =
      !lastVariant.size?.trim() &&
      !lastVariant.colour?.trim() &&
      lastVariant.stock === 0 &&
      lastVariant.files.length === 0 &&
      lastVariant.images.length === 0;

    if (isEmpty) {
      setStatus({
        saving: false,
        error: "Please fill in the current variant before adding a new one.",
      });
      return;
    }

    setVariants((prev) => [
      ...prev,
      {
        id: "temp-" + Date.now(),
        size: "",
        colour: "",
        stock: 0,
        images: [],
        files: [],
      },
    ]);

    setStatus((prev) => ({ ...prev, error: "" }));
  };

  const removeVariant = (index) => {
    const variantToRemove = variants[index];
    if (typeof variantToRemove.id === "number") {
      setDeletedVariantIds((prev) => [...prev, variantToRemove.id]);
    }
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!isEdit && !values.code.trim()) {
      setStatus({ saving: false, error: "Please enter a product code." });
      return;
    }
    if (!values.categoryId) {
      setStatus({
        saving: false,
        error: "Please choose a category.",
      });
      return;
    }
    if (variants.length === 0) {
      setStatus({
        saving: false,
        error: "A product must have at least one variant.",
      });
      return;
    }

    for (let i = 0; i < variants.length; i++) {
      const v = variants[i];
      const totalPhotos = v.images.length + v.files.length;
      if (i === 0 && totalPhotos === 0) {
        setStatus({
          saving: false,
          error: "The first variant must have at least one cover photo.",
        });
        return;
      }
    }

    setStatus({ saving: true, error: "" });

    try {
      if (isEdit) {
        const payload = {};
        const codeTrim = values.code.trim().toUpperCase();
        const nameTrim = values.name.trim();
        const catIdNum = Number(values.categoryId);
        const priceNum = Number(values.price);
        const descTrim = values.description.trim();
        const newDetails = tags.length > 0 ? { tags } : null;

        if (codeTrim !== (product.code || "")) payload.code = codeTrim;
        if (nameTrim !== (product.name || "")) payload.name = nameTrim;
        if (catIdNum !== product.categoryId) payload.categoryId = catIdNum;
        if (priceNum !== product.price) payload.price = priceNum;
        if (descTrim !== (product.description || ""))
          payload.description = descTrim;
        if (
          JSON.stringify(newDetails) !== JSON.stringify(product.details || null)
        )
          payload.details = newDetails;

        const variantChanges = {
          deletedIds: deletedVariantIds,
          updated: variants.filter((v) => typeof v.id === "number"),
          added: variants.filter((v) => typeof v.id !== "number"),
        };
        await onUpdate(product.id, payload, variantChanges);
      } else {
        const payload = {
          code: values.code.trim().toUpperCase(),
          name: values.name.trim(),
          categoryId: Number(values.categoryId),
          price: Number(values.price),
          description: values.description.trim(),
          details: tags.length > 0 ? { tags } : null,
          variants: variants.map((v) => ({
            size: v.size.trim(),
            colour: v.colour.trim(),
            stock: Number(v.stock) || 0,
          })),
        };
        await onCreate(
          payload,
          variants.map((v) => v.files),
        );
      }
      setStatus({ saving: false, error: "" });
      handleClose();
    } catch (err) {
      setStatus({ saving: false, error: err.message });
    }
  };

  const variantSummary = useMemo(() => {
    if (!isEdit) return "";
    const activeCount = variants.length;
    return `${activeCount} variant${activeCount === 1 ? "" : "s"}`;
  }, [variants, isEdit]);

  const canGenerate = !generating && values.name.trim();

  return (
    <div
      onClick={handleClose}
      className={`fixed inset-0 z-[60] flex justify-end ${
        isClosing ? "backdrop-out" : "backdrop-in"
      }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-editor-title"
        onClick={(e) => e.stopPropagation()}
        className={`${
          isClosing ? "drawer-out" : "drawer-in"
        } flex h-full w-full max-w-xl flex-col overflow-hidden border-l border-white/10 bg-gradient-to-b from-stone to-ink shadow-2xl shadow-ink/50`}
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-8 py-6">
          <div className="min-w-0">
            <h2
              id="product-editor-title"
              className="truncate text-xl font-light text-cream"
            >
              {isEdit ? product.name : "New product"}
            </h2>
            <div className="mt-1 flex items-center gap-2 text-sm font-light text-mist/60">
              {isEdit ? (
                <>
                  {product.code && (
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-sand/70">
                      {product.code}
                    </span>
                  )}
                  {product.code && <span>·</span>}
                  <span>{product.category} ·</span>
                  <span>{formatPrice(product.price)} ·</span>
                  <span className="inline-flex items-center gap-1">
                    {variantSummary}
                    {hasUnsavedChanges && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5 align-middle">
                        <span className="relative flex h-1.5 w-1.5 shrink-0">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75"></span>
                          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-400"></span>
                        </span>
                        <span className="text-[0.5rem] font-medium uppercase tracking-[0.08em] text-amber-300 leading-none">
                          Unsaved Changes
                        </span>
                      </span>
                    )}
                  </span>
                </>
              ) : (
                "Details, stock and at least one photo."
              )}
            </div>
            {isEdit &&
              (hasReviews ? (
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/admin/reviews?search=${encodeURIComponent(product.name)}&productId=${product.id}`,
                    )
                  }
                  className="mt-2 flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-light text-cream transition-colors hover:border-white/20 hover:bg-white/10"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.5}
                    className="h-3 w-3 text-sand"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
                    />
                  </svg>
                  Read Review
                </button>
              ) : (
                <span className="mt-2 inline-flex items-center text-xs font-light text-mist/40 py-1">
                  No reviews exist
                </span>
              ))}
          </div>

          <button
            type="button"
            onClick={handleClose}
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

        {/* Scrollable Form */}
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-8 py-7">
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Code */}
              <div>
                <label className={LABEL} htmlFor="product-code">
                  Code <span className="text-sand">*</span>
                </label>
                <input
                  id="product-code"
                  ref={firstFieldRef}
                  value={values.code}
                  onChange={(e) => {
                    const val = e.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, "")
                      .slice(0, 20);
                    setValues((prev) => ({ ...prev, code: val }));
                    setStatus((prev) =>
                      prev.error ? { ...prev, error: "" } : prev,
                    );
                  }}
                  placeholder="e.g. SLK001"
                  maxLength={20}
                  className={`${FIELD} font-mono tracking-widest uppercase`}
                  required
                  disabled={isEdit}
                  title={
                    isEdit
                      ? "Product code cannot be changed after creation"
                      : ""
                  }
                />
                {isEdit && (
                  <p className="mt-1 text-[0.6rem] text-mist/40">
                    Code cannot be changed after creation.
                  </p>
                )}
              </div>

              {/* Name */}
              <div>
                <label className={LABEL} htmlFor="product-name">
                  Name <span className="text-sand">*</span>
                </label>
                <input
                  id="product-name"
                  value={values.name}
                  onChange={set("name")}
                  placeholder="Ivory Chanderi 2-Piece Suit"
                  className={FIELD}
                  required
                />
              </div>

              {/* Category - Optional now */}
              <div>
                <label className={LABEL} htmlFor="product-category">
                  Category
                </label>
                <FilterDropdown
                  id="product-category"
                  value={values.categoryId}
                  onChange={(val) => {
                    setValues((prev) => ({ ...prev, categoryId: val }));
                    setStatus((prev) =>
                      prev.error ? { ...prev, error: "" } : prev,
                    );
                  }}
                  options={categoryOptions.map((category) => ({
                    value: String(category.id),
                    label: category.name,
                  }))}
                  placeholder={
                    categoryOptions.length
                      ? "Choose a category"
                      : "No categories yet"
                  }
                  variant="form"
                />
              </div>

              {/* Price */}
              <div>
                <label className={LABEL} htmlFor="product-price">
                  Price (PKR) <span className="text-sand">*</span>
                </label>
                <input
                  id="product-price"
                  type="number"
                  min="0"
                  step="1"
                  value={values.price}
                  onChange={(e) => {
                    const val = e.target.value;
                    // Allow empty string or valid numbers
                    if (val === "" || /^\d*\.?\d*$/.test(val)) {
                      setValues((prev) => ({ ...prev, price: val }));
                      setStatus((prev) =>
                        prev.error ? { ...prev, error: "" } : prev,
                      );
                    }
                  }}
                  onBlur={(e) => {
                    const val = e.target.value;
                    if (val !== "" && !isNaN(Number(val)) && Number(val) >= 0) {
                      setValues((prev) => ({
                        ...prev,
                        price: String(Number(val)),
                      }));
                    }
                  }}
                  placeholder="8500"
                  className={`${FIELD} tabular-nums`}
                  required
                />
              </div>

              {/* Description */}
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    className={LABEL}
                    htmlFor="product-description"
                    style={{ marginBottom: 0 }}
                  >
                    Description
                    {hasGenerated && (
                      <span className="ml-2 text-[0.5rem] uppercase tracking-[0.08em] text-emerald-400">
                        AI Generated
                      </span>
                    )}
                  </label>

                  <button
                    type="button"
                    onClick={handleGenerateDescription}
                    disabled={!canGenerate || generating}
                    className={`rounded border px-2.5 py-1 text-[0.6rem] uppercase tracking-[0.12em] transition-colors ${
                      !canGenerate || generating
                        ? "border-white/15 text-mist/70 cursor-not-allowed disabled:opacity-30"
                        : "border-sand/30 text-sand hover:border-sand/60 hover:bg-white/5 cursor-pointer"
                    }`}
                  >
                    {generating ? (
                      <span className="flex items-center gap-1.5">
                        <span className="inline-block h-2 w-2 animate-spin rounded-full border border-sand border-t-transparent" />
                        Generating...
                      </span>
                    ) : hasGenerated && values.description ? (
                      "Regenerate"
                    ) : (
                      "Generate"
                    )}
                  </button>
                </div>
                <textarea
                  id="product-description"
                  rows={3}
                  value={values.description}
                  onChange={set("description")}
                  placeholder="Enter a short description or click 'Generate' for AI-powered description."
                  className={`${FIELD} resize-none`}
                />
              </div>

              {/* Feature Tags */}
              <TagsInput tags={tags} onChange={setTags} />
            </div>

            {/* Variants Section */}
            <div className="mt-7 border-t border-white/10 pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[0.65rem] uppercase tracking-[0.15em] text-mist/70">
                    Variants ({variants.length})
                  </p>
                  <p className="mt-1 text-xs font-light text-mist/50">
                    Stock is counted per variant. The first variant's photos are
                    what the catalogue shows.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addVariant}
                  className="shrink-0 rounded-full border border-white/15 px-3 py-1.5 text-xs font-medium text-mist transition-all hover:border-cream/40 hover:bg-white/5 hover:text-cream"
                >
                  + Add variant
                </button>
              </div>

              <ul className="mt-4 space-y-3">
                {variants.map((variant, index) => (
                  <li
                    key={variant.id}
                    className="rounded-xl border border-white/10 bg-white/[0.02] p-4"
                  >
                    <div className="grid grid-cols-[1fr_1fr_5.5rem_2rem] items-center gap-2">
                      <div>
                        <p className={`${LABEL} mb-1`}>Size</p>
                        <SizeSelect
                          value={variant.size}
                          onChange={(val) =>
                            handleVariantChange(index, "size", val)
                          }
                          placeholder="Select size"
                          ariaLabel={`Variant ${index + 1} size`}
                        />
                      </div>
                      <div>
                        <p className={`${LABEL} mb-1`}>Colour</p>
                        <input
                          value={variant.colour}
                          onChange={(e) =>
                            handleVariantChange(index, "colour", e.target.value)
                          }
                          placeholder="Multicolour"
                          aria-label={`Variant ${index + 1} colour`}
                          className={FIELD}
                        />
                      </div>
                      <div>
                        <p className={`${LABEL} mb-1`}>Stock</p>
                        <input
                          type="number"
                          min="0"
                          value={variant.stock}
                          onChange={createNumberHandler(
                            (val) =>
                              handleVariantChange(
                                index,
                                "stock",
                                Number(val) || 0,
                              ),
                            {
                              min: 0,
                              max: MAX_AMOUNT,
                              allowDecimal: false,
                            },
                          )}
                          onBlur={formatNumberOnBlur(
                            (val) =>
                              handleVariantChange(
                                index,
                                "stock",
                                Number(val) || 0,
                              ),
                            {
                              min: 0,
                              max: MAX_AMOUNT,
                              allowDecimal: false,
                            },
                          )}
                          placeholder="0"
                          aria-label={`Variant ${index + 1} stock`}
                          className={`${FIELD} tabular-nums`}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => removeVariant(index)}
                        disabled={variants.length === 1}
                        aria-label={`Remove variant ${index + 1}`}
                        className="mt-5 justify-self-center text-lg leading-none text-mist/60 transition-colors hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        ×
                      </button>
                    </div>

                    {/* Photo strip */}
                    <div className="mt-4 border-t border-white/5 pt-3">
                      <p className="mb-2 text-[0.6rem] uppercase tracking-[0.12em] text-mist/50">
                        Photos{" "}
                        <span className="normal-case text-mist/30">
                          (Drag to reorder)
                        </span>
                      </p>
                      <VariantPhotosUnified
                        images={variant.images}
                        files={variant.files}
                        onChange={(photos) => handlePhotosChange(index, photos)}
                        label={`variant ${index + 1}`}
                        required={index === 0}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>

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
              onClick={handleClose}
              className="rounded-xl border border-white/15 px-6 py-2.5 text-sm font-medium text-mist transition-all hover:border-cream/40 hover:bg-white/5 hover:text-cream"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={status.saving || (isEdit && !hasUnsavedChanges)}
              className="rounded-xl bg-cream px-6 py-2.5 text-sm font-medium tracking-wide text-ink transition-all hover:bg-sand disabled:hover:bg-cream disabled:cursor-not-allowed disabled:opacity-40"
            >
              {status.saving
                ? "Saving…"
                : isEdit
                  ? "Save changes"
                  : "Create product"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
