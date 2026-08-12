/**
 * The admin categories screen, at /admin/categories: the shoppable groups the
 * catalogue is filed into. Selecting a row opens it in the same drawer a new
 * one is written in, the way the discounts screen works.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import {
  fetchCategories,
  fetchCategorySummary,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../../api/admin";
import { formatCount } from "../../utils/format";
import { useQueryState } from "../../hooks/useQueryState";
import AdminLayout from "../../layouts/AdminLayout";
import StatCard from "./shared/StatCard";
import ConfirmDialog from "./shared/ConfirmDialog";
import CategoryEditor from "./CategoryEditor";
import Toggle from "./shared/Toggle";
import useInfiniteList from "../../hooks/useInfiniteList";
import { PAGE_LIMIT } from "../../config";
import { useDebounce } from "../../hooks/useDebounce";
import SearchInput from "./shared/SearchInput";

const STAT_ICON = {
  categories:
    "M9.75 3.75a.75.75 0 01.75-.75h4.5a.75.75 0 01.75.75v7.5a.75.75 0 01-.75.75h-4.5a.75.75 0 01-.75-.75v-7.5zM3.75 12.75a.75.75 0 01.75-.75h4.5a.75.75 0 01.75.75v7.5a.75.75 0 01-.75.75h-4.5a.75.75 0 01-.75-.75v-7.5zM15.75 15.75a.75.75 0 01.75-.75h4.5a.75.75 0 01.75.75v4.5a.75.75 0 01-.75.75h-4.5a.75.75 0 01-.75-.75v-4.5z",
  products:
    "M3.75 6.75l8.25-4.5 8.25 4.5m-16.5 0v10.5l8.25 4.5 8.25-4.5V6.75m-16.5 0l8.25 4.5m0 0l8.25-4.5m-8.25 4.5v9",
  empty:
    "M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z",
  star: "M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z",
};

const GRID = "grid grid-cols-[1fr_6rem_8rem_9rem] items-center gap-12";

function StatusPill({ visible }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[0.65rem] font-light ${
        visible
          ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
          : "border-white/15 bg-white/5 text-mist/60"
      }`}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
      />
      {visible ? "Active" : "Hidden"}
    </span>
  );
}

function CategoryRow({ category, onEdit, onToggle, onDelete }) {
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
        aria-label={`Edit ${category.name}`}
        className={`${GRID} group cursor-pointer px-4 py-3 transition-colors hover:bg-white/[0.04] focus:bg-white/[0.04] focus:outline-none`}
      >
        <div className="min-w-0">
          <p
            className="truncate text-sm font-light text-cream transition-colors group-hover:text-sand"
            title={category.name}
          >
            {category.name}
          </p>
          <p
            className="mt-0.5 truncate text-xs font-light text-mist/50"
            title={category.description || undefined}
          >
            {category.description || "No description"}
          </p>
        </div>

        <p className="text-center text-xs font-light text-mist/60">
          <span className="text-sm text-cream tabular-nums">
            {formatCount(category.productCount)}
          </span>
        </p>

        <div className="flex justify-center">
          <StatusPill visible={category.isVisible} />
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            aria-label={`Delete ${category.name}`}
            className="rounded-md p-1.5 text-mist/40 opacity-0 transition-all hover:text-red-400 hover:bg-red-400/10 focus-visible:opacity-100 group-hover:opacity-100"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              className="h-4 w-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
              />
            </svg>
          </button>
          <Toggle
            checked={category.isVisible}
            onChange={onToggle}
            label={`${category.isVisible ? "Hide" : "Show"} ${category.name}`}
          />
        </div>
      </div>
    </li>
  );
}

export default function AdminCategories() {
  const [search, setSearch] = useQueryState("search");
  const debouncedSearch = useDebounce(search);
  const [editing, setEditing] = useState(null); // null | 'new' | category id
  const [deleting, setDeleting] = useState(null);
  const [deleteState, setDeleteState] = useState({ busy: false, error: "" });
  const sentinelRef = useRef(null);

  const filters = useMemo(
    () => ({ search: debouncedSearch ? debouncedSearch.trim() : "" }),
    [debouncedSearch],
  );

  const fetchFn = useCallback((params) => fetchCategories(params), []);

  const {
    items: categories,
    hasMore,
    loading,
    error,
    loadMore,
    reset,
  } = useInfiniteList(fetchFn, { limit: PAGE_LIMIT, filters });

  const firstMount = useRef(true);
  useEffect(() => {
    if (firstMount.current) {
      firstMount.current = false;
      return;
    }
    reset();
  }, [debouncedSearch]);

  useEffect(() => {
    if (!loading && !categories.length && !error) loadMore();
  }, [categories.length, loading, error]);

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

  const totals = useMemo(
    () => ({
      visible: categories.filter((c) => c.isVisible).length,
      hidden: categories.filter((c) => !c.isVisible).length,
      categorised: categories.reduce((sum, c) => sum + c.productCount, 0),
      empty: categories.filter((c) => c.productCount === 0).length,
    }),
    [categories],
  );

  const highestRatedCategory = useMemo(() => {
    const rated = categories.filter((c) => c.avgRating > 0);
    if (rated.length === 0) return null;
    return [...rated].sort((a, b) => {
      if (b.avgRating !== a.avgRating) {
        return b.avgRating - a.avgRating;
      }
      if (b.productCount !== a.productCount) {
        return b.productCount - a.productCount;
      }
      return a.name.localeCompare(b.name);
    })[0];
  }, [categories]);

  const editingCategory =
    editing && editing !== "new"
      ? categories.find((c) => c.id === editing)
      : null;

  const takenNames = useMemo(
    () =>
      categories.filter((c) => c.id !== editingCategory?.id).map((c) => c.name),
    [categories, editingCategory],
  );

  const [catSummary, setCatSummary] = useState(null);

  const loadSummary = useCallback(() => {
    fetchCategorySummary()
      .then(setCatSummary)
      .catch((err) => console.error("Error loading category summary:", err));
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleSave = async (payload) => {
    if (editingCategory) {
      const updated = await updateCategory(editingCategory.id, payload);
      reset();
      loadSummary();
      toast.success(`${updated.name} updated.`);
    } else {
      const created = await createCategory(payload);
      reset();
      loadSummary();
      toast.success(`${created.name} created.`);
    }
  };

  const handleToggle = async (category, isVisible) => {
    try {
      await updateCategory(category.id, { isVisible });
      reset();
      loadSummary();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
    if (deleting && deleting.productCount > 0) {
      const productCount = deleting.productCount;
      const message =
        productCount === 1
          ? `Cannot delete "${deleting.name}" because it has 1 product. Please delete or reassign the product first.`
          : `Cannot delete "${deleting.name}" because it has ${productCount} products. Please delete or reassign all products first.`;

      setDeleteState({ busy: false, error: message });
      toast.error(message);
      return;
    }

    setDeleteState({ busy: true, error: "" });
    try {
      await deleteCategory(deleting.id);
      reset();
      loadSummary();
      toast.success(`${deleting.name} deleted.`);
      setDeleting(null);
      setDeleteState({ busy: false, error: "" });
    } catch (err) {
      setDeleteState({ busy: false, error: err.message });
      toast.error(err.message);
    }
  };

  const totalCatCount = catSummary?.totalCategories ?? categories.length;
  const activeCount = catSummary?.activeCategories ?? totals.visible;
  const hiddenCount = catSummary?.hiddenCategories ?? totals.hidden;
  const emptyCount = catSummary?.emptyCategories ?? totals.empty;
  const topCatName =
    catSummary?.highestRatedCategory?.name ?? highestRatedCategory?.name;
  const topCatRating =
    catSummary?.highestRatedCategory?.rating ?? highestRatedCategory?.avgRating;

  return (
    <AdminLayout
      title="Categories"
      subtitle="Organise the catalogue into shoppable groups."
      action={
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="rounded-xl bg-cream px-5 py-2.5 text-sm font-medium tracking-wide text-ink transition-all hover:bg-sand"
        >
          + New category
        </button>
      }
    >
      {loading && categories.length === 0 && (
        <div className="mt-6 space-y-2">
          {[0, 1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-14 animate-pulse rounded-lg border border-white/10 bg-stone/60"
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
              label="Categories"
              value={formatCount(totalCatCount)}
              hint={`${activeCount} active · ${hiddenCount} hidden`}
              accent="#3987e5"
              icon={STAT_ICON.categories}
            />
            <StatCard
              label="Highest rated category"
              value={topCatName ? topCatName : "N/A"}
              hint={
                topCatRating
                  ? `Rating: ${Number(topCatRating).toFixed(1)}`
                  : "No ratings yet"
              }
              accent="#facc15"
              icon={STAT_ICON.star}
            />
            <StatCard
              label="Empty categories"
              value={formatCount(emptyCount)}
              hint="No products assigned"
              accent="#c98500"
              icon={STAT_ICON.empty}
              highlight={emptyCount > 0}
            />
          </div>

          <div className="mt-6 flex justify-end">
            <div className="relative">
              <label className="sr-only" htmlFor="discount-search">
                Search categories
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
              <SearchInput
                id="discount-search"
                value={search}
                onChange={setSearch}
                placeholder="Search by name or code"
                className="max-w-xs flex-1"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-mist/40 transition-colors hover:bg-white/10 hover:text-cream focus:outline-none focus:ring-1 focus:ring-sand/40"
                  aria-label="Clear search"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              )}
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
            <div
              className={`${GRID} border-b border-white/10 bg-white/[0.03] px-4 py-2.5 text-[0.6rem] uppercase tracking-[0.15em] text-mist/60`}
            >
              <span>Category</span>
              <span className="text-center">Products</span>
              <span className="text-center">Status</span>
              <span className="text-right">Visible</span>
            </div>
            {categories.length === 0 && !loading ? (
              <p className="px-4 py-14 text-center text-sm font-light text-mist/70">
                No categories found matching criteria.
              </p>
            ) : (
              <ul>
                {categories.map((category) => (
                  <CategoryRow
                    key={category.id}
                    category={category}
                    onEdit={() => setEditing(category.id)}
                    onToggle={(next) => handleToggle(category, next)}
                    onDelete={() => {
                      setDeleting(category);
                      setDeleteState({ busy: false, error: "" });
                    }}
                  />
                ))}
              </ul>
            )}
            {loading && categories.length > 0 && (
              <div className="py-4 text-center text-xs font-light text-mist/60 animate-pulse">
                Loading more categories...
              </div>
            )}
            <div ref={sentinelRef} className="h-1" aria-hidden="true" />
          </div>
        </>
      )}

      {editing && (
        <CategoryEditor
          key={editing}
          category={editingCategory}
          takenNames={takenNames}
          onSave={handleSave}
          onDismiss={() => setEditing(null)}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          body="This removes the category from the list. If category contains products, reassign them to a new category first to delete this category"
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
