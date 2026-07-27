/**
 * The drawer a category is written in, for both a new one and an existing one:
 * name, description and whether the storefront shows it. Field names match the
 * admin API's JSON.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import Toggle from "./shared/Toggle";

const FIELD =
  "w-full rounded-lg border border-white/10 bg-ink/60 px-3 py-2.5 text-sm text-cream placeholder-mist/40 transition-colors focus:border-sand/60 focus:outline-none";
const LABEL =
  "mb-1.5 block text-[0.65rem] uppercase tracking-[0.15em] text-mist/70";
const HINT = "mt-1.5 text-xs font-light text-mist/50";
const OPTIONAL = "tracking-normal normal-case text-mist/40";

export default function CategoryEditor({
  category,
  takenNames = [],
  onSave,
  onDismiss,
}) {
  const isEdit = Boolean(category);
  const firstFieldRef = useRef(null);

  const [values, setValues] = useState(() => ({
    name: category?.name ?? "",
    description: category?.description ?? "",
    isVisible: category?.isVisible ?? true,
  }));
  const [status, setStatus] = useState({ saving: false, error: "" });
  const [isClosing, setIsClosing] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(onDismiss, 280);
  };

  const taken = useMemo(
    () => new Set(takenNames.map((name) => name.toLowerCase())),
    [takenNames],
  );

  const nameTaken = taken.has(values.name.trim().toLowerCase());

  const checkForUnsavedChanges = () => {
    if (!category) {
      return (
        values.name.trim() !== "" ||
        values.description.trim() !== "" ||
        values.isVisible !== true
      );
    }

    const nameChanged = values.name.trim() !== (category.name ?? "");
    const descriptionChanged =
      values.description.trim() !== (category.description ?? "");
    const visibilityChanged = values.isVisible !== category.isVisible;

    return nameChanged || descriptionChanged || visibilityChanged;
  };

  useEffect(() => {
    setHasUnsavedChanges(checkForUnsavedChanges());
  }, [values, category]);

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

  const set = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setStatus((prev) => (prev.error ? { ...prev, error: "" } : prev));
  };

  const fail = (error) => setStatus({ saving: false, error });

  const handleSubmit = async (event) => {
    event.preventDefault();

    const name = values.name.trim();

    if (name.length < 2)
      return fail("Give the category a name of at least two characters.");
    if (taken.has(name.toLowerCase()))
      return fail(`There is already a category called ${name}. Pick another.`);
    if (!values.description.trim()) {
      return fail("Please provide a description for the category.");
    }
    setStatus({ saving: true, error: "" });

    try {
      await onSave({
        name,
        description: values.description.trim() || null,
        isVisible: values.isVisible,
      });
      handleClose();
    } catch (error) {
      fail(error.message);
    }
  };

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
        aria-labelledby="category-editor-title"
        onClick={(e) => e.stopPropagation()}
        className={`${
          isClosing ? "drawer-out" : "drawer-in"
        } flex h-full w-full max-w-lg flex-col overflow-hidden border-l border-white/10 bg-gradient-to-b from-stone/95 to-ink/95 shadow-2xl shadow-ink/50`}
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-8 py-6">
          <div className="min-w-0">
            <h2
              id="category-editor-title"
              className="truncate text-xl font-light text-cream"
            >
              {isEdit ? category.name : "New category"}
            </h2>
            <div className="mt-1 flex items-center gap-2 text-sm font-light text-mist/60">
              {isEdit ? (
                <>
                  <span>
                    {category.productCount}{" "}
                    {category.productCount === 1 ? "product" : "products"} filed
                    here
                  </span>
                  {hasUnsavedChanges && (
                    <span className="flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5">
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75"></span>
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-400"></span>
                      </span>
                      <span className="text-[0.5rem] font-medium uppercase tracking-[0.08em] text-amber-300">
                        Unsaved Changes
                      </span>
                    </span>
                  )}
                </>
              ) : (
                "Add a category to organise your products."
              )}
            </div>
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

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-8 py-6">
            <div>
              <label className={LABEL} htmlFor="category-name">
                Name <span className="text-sand">*</span>
              </label>
              <input
                id="category-name"
                ref={firstFieldRef}
                value={values.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="Unstitched Suits"
                aria-invalid={nameTaken}
                aria-describedby="category-name-hint"
                className={`${FIELD} ${
                  nameTaken ? "border-red-400/60 focus:border-red-400/60" : ""
                }`}
              />
              <p
                id="category-name-hint"
                className={
                  nameTaken ? "mt-1.5 text-xs font-light text-red-400" : HINT
                }
              >
                {nameTaken
                  ? `There is already a category called ${values.name.trim()}.`
                  : isEdit
                    ? "Renaming this moves every product in it to the new name."
                    : "This is what products are filed under."}
              </p>
            </div>

            <div className="mt-6">
              <label className={LABEL} htmlFor="category-description">
                Description <span className="text-sand">*</span>
              </label>
              <textarea
                id="category-description"
                rows={3}
                value={values.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Chanderi, banarsi and cotton unstitched fabrics."
                className={`${FIELD} resize-none`}
                required
              />
              <p className={HINT}>
                A short note about what belongs in this group.
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-6">
              <div>
                <p className="text-sm font-light text-cream">Visible</p>
                <p className="mt-0.5 text-xs font-light text-mist/50">
                  Turn off to hide this category from the storefront.
                </p>
              </div>
              <Toggle
                checked={values.isVisible}
                onChange={(next) => set("isVisible", next)}
                label="Visible"
              />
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
              className="rounded-xl bg-cream px-6 py-2.5 text-sm font-medium tracking-wide text-ink transition-all hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
            >
              {status.saving
                ? "Saving…"
                : isEdit
                  ? "Save changes"
                  : "Create category"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
