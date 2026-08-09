/**
 * The admin discounts screen, at /admin/discounts: coupon codes and automatic
 * sales. Selecting a row opens it in the same drawer a new one is written in.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import {
  fetchDiscounts,
  fetchDiscountSummary,
  createDiscount,
  updateDiscount,
  deleteDiscount,
} from "../../api/admin";
import {
  formatCount,
  formatDate,
  formatPlainPrice,
  formatPrice,
} from "../../utils/format";
import { useQueryState } from "../../hooks/useQueryState";
import AdminLayout from "../../layouts/AdminLayout";
import StatCard from "./shared/StatCard";
import ConfirmDialog from "./shared/ConfirmDialog";
import DiscountEditor from "./DiscountEditor";
import Toggle from "./shared/Toggle";
import FilterDropdown from "./shared/FilterDropdown";
import CopyButton from "./shared/CopyButton";
import {
  DISCOUNT_TYPES,
  STATUS_LABELS,
  STATUS_TONES,
  TYPE_TONES,
  discountStatus,
} from "./discountConstants";
import useInfiniteList from "../../hooks/useInfiniteList";
import { PAGE_LIMIT } from "../../config";
import { useDebounce } from "../../hooks/useDebounce";

const STAT_ICON = {
  active:
    "M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z",
  redemptions:
    "M21 11.25v8.25a1.5 1.5 0 01-1.5 1.5H5.25a1.5 1.5 0 01-1.5-1.5v-8.25M12 4.875A2.625 2.625 0 109.375 7.5H12m0-2.625V7.5m0-2.625A2.625 2.625 0 1114.625 7.5H12m0 0V21m-8.625-9.75h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z",
  impact:
    "M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33",
};

const typeLabel = (key) =>
  DISCOUNT_TYPES.find((type) => type.key === key)?.label ?? key;

const valueLabel = (discount) =>
  discount.valueType === "percentage"
    ? `${discount.value}% off`
    : `${formatPlainPrice(discount.value)} off`;

const ROW_GRID =
  "grid grid-cols-[minmax(120px,1.6fr)_minmax(64px,0.8fr)_minmax(64px,0.8fr)_minmax(64px,0.8fr)_minmax(64px,0.8fr)_minmax(56px,0.7fr)_minmax(76px,0.9fr)_minmax(92px,1fr)_minmax(56px,0.7fr)]";

function Schedule({ discount }) {
  if (!discount.startAt)
    return (
      <p className="text-[0.65rem] font-light text-mist/40">Not scheduled</p>
    );

  return (
    <p className="whitespace-nowrap text-[0.65rem] font-light tabular-nums text-mist/60">
      <span className="text-cream/80">{formatDate(discount.startAt)}</span>
      {discount.endAt ? (
        <span>→{formatDate(discount.endAt)}</span>
      ) : (
        <span>→no end</span>
      )}
    </p>
  );
}

function Pill({ tone, children, dot }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-1 text-[0.6rem] lg:text-[0.65rem] font-light ${tone}`}
    >
      {dot && (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
        />
      )}
      {children}
    </span>
  );
}

function UsageDisplay({ discount }) {
  const { usageCount, usageLimit } = discount;
  const used = usageCount || 0;
  const limit = usageLimit || null;

  const getUsageText = () => {
    if (limit === null) {
      return `${used} / ∞`;
    }
    return `${used} / ${limit}`;
  };

  const getColor = () => {
    if (limit !== null && used >= limit) return "text-red-400";
    if (limit !== null && used >= limit * 0.8) return "text-amber-400";
    return "text-cream";
  };

  const color = getColor();

  return (
    <div className="flex flex-col items-center">
      <span className={`text-xs lg:text-sm font-light tabular-nums ${color}`}>
        {getUsageText()}
      </span>
    </div>
  );
}

function DiscountRow({ discount, onEdit, onToggle, onDelete }) {
  const status = discountStatus(discount);
  const heldBySchedule =
    discount.isActive && (status === "scheduled" || status === "expired");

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
        aria-label={`Edit ${discount.name}`}
        className={`group ${ROW_GRID} cursor-pointer items-center gap-2 lg:gap-4 px-3 lg:px-4 py-3 transition-colors hover:bg-white/[0.04] focus:bg-white/[0.04] focus:outline-none`}
      >
        {/* Discount Name */}
        <div className="min-w-0">
          <p
            className="truncate text-xs lg:text-sm font-light text-cream transition-colors group-hover:text-sand"
            title={discount.name}
          >
            {discount.name}
          </p>
          <p
            className="mt-0.5 hidden truncate text-xs font-light text-mist/50 lg:block"
            title={discount.description || undefined}
          >
            {discount.description || "No description"}
          </p>
        </div>

        {/* Type */}
        <div className="flex min-w-0 justify-center">
          <Pill tone={TYPE_TONES[discount.type]}>
            {typeLabel(discount.type)}
          </Pill>
        </div>

        {/* Code */}
        <div className="flex min-w-0 justify-center">
          {discount.code ? (
            <div className="group/code relative flex min-w-0 items-center gap-1">
              <span
                className="max-w-full truncate rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[0.55rem] lg:text-[0.6rem] tracking-[0.1em] text-sand"
                title={discount.code}
              >
                {discount.code}
              </span>
              <CopyButton text={discount.code} ariaLabel="Copy discount code" />
            </div>
          ) : (
            <span
              className="text-xs lg:text-sm font-light text-mist/40"
              title="Automatic sale: no code to enter"
            >
              —
            </span>
          )}
        </div>

        {/* Value */}
        <p
          className="min-w-0 truncate text-center text-xs lg:text-sm font-light text-cream"
          title={valueLabel(discount)}
        >
          {valueLabel(discount)}
        </p>

        {/* Min Order */}
        <p
          className="min-w-0 truncate text-center text-xs lg:text-sm font-light text-cream"
          title={
            discount.minOrderAmount
              ? `Min order amount: ${formatPrice(discount.minOrderAmount)}`
              : "No minimum order amount"
          }
        >
          {discount.minOrderAmount ? formatPrice(discount.minOrderAmount) : "—"}
        </p>

        {/* Usage */}
        <div className="flex min-w-0 justify-center">
          <UsageDisplay discount={discount} />
        </div>

        {/* Status */}
        <div className="flex min-w-0 justify-center">
          <Pill tone={STATUS_TONES[status]} dot>
            {STATUS_LABELS[status]}
          </Pill>
        </div>

        {/* Dates */}
        <div className="flex min-w-0 justify-center">
          <Schedule discount={discount} />
        </div>

        {/* Actions */}
        <div className="flex min-w-0 items-center justify-center gap-2 lg:gap-3">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            aria-label={`Delete ${discount.name}`}
            className="rounded-md p-1 text-mist/40 transition-colors hover:text-red-400"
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
          <span
            title={
              heldBySchedule
                ? `${STATUS_LABELS[status]}: edit its dates to make it live`
                : undefined
            }
          >
            <Toggle
              checked={status === "active"}
              disabled={heldBySchedule}
              onChange={() => onToggle(!discount.isActive)}
              label={`${discount.isActive ? "Disable" : "Enable"} ${discount.name}`}
            />
          </span>
        </div>
      </div>
    </li>
  );
}

export default function AdminDiscounts() {
  const [search, setSearch] = useQueryState("search");
  const debouncedSearch = useDebounce(search);
  const [typeFilter, setTypeFilter] = useQueryState("type", "all");
  const [editing, setEditing] = useState(null); // null | 'new' | discount id
  const [deleting, setDeleting] = useState(null);
  const [deleteState, setDeleteState] = useState({ busy: false, error: "" });
  const [toggling, setToggling] = useState(null); // null | { discount, isActive }
  const [toggleState, setToggleState] = useState({ busy: false, error: "" });
  const sentinelRef = useRef(null);

  const filters = useMemo(
    () => ({
      ...(debouncedSearch ? { search: debouncedSearch.trim() } : {}),
      ...(typeFilter !== "all" ? { type: typeFilter } : {}),
    }),
    [debouncedSearch, typeFilter],
  );

  const fetchFn = useCallback(async (params) => {
    return await fetchDiscounts(params);
  }, []);

  const {
    items: discounts,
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
  }, [debouncedSearch, typeFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!loading && !discounts.length && !error) loadMore();
  }, [discounts.length, loading, error]); // eslint-disable-line react-hooks/exhaustive-deps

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

  const activeCount = useMemo(
    () => discounts.filter((d) => discountStatus(d) === "active").length,
    [discounts],
  );

  const editingDiscount =
    editing && editing !== "new"
      ? discounts.find((d) => d.id === editing)
      : null;

  const takenCodes = useMemo(
    () =>
      discounts
        .filter((d) => d.code && d.id !== editingDiscount?.id)
        .map((d) => d.code),
    [discounts, editingDiscount],
  );

  const handleSave = async (payload) => {
    if (editingDiscount) {
      const updated = await updateDiscount(editingDiscount.id, payload);
      reset();
      toast.success(`${updated.name} updated.`);
    } else {
      const created = await createDiscount(payload);
      reset();
      toast.success(`${created.name} created.`);
    }
  };

  const handleDelete = async () => {
    const status = discountStatus(deleting);
    if (status === "active") {
      setDeleteState({
        busy: false,
        error: "Cannot delete an active discount. Please deactivate it first.",
      });
      return;
    }
    setDeleteState({ busy: true, error: "" });
    try {
      await deleteDiscount(deleting.id);
      reset();
      toast.success(`${deleting.name} deleted.`);
      setDeleting(null);
      setDeleteState({ busy: false, error: "" });
    } catch (err) {
      setDeleteState({ busy: false, error: err.message });
    }
  };

  const handleToggle = async (discount, isActive) => {
    if (!isActive) {
      setToggling({ discount, isActive });
      setToggleState({ busy: false, error: "" });
      return;
    }
    try {
      const updated = await updateDiscount(discount.id, { isActive });
      reset();
      toast.success(`${updated.name} is now active.`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const confirmToggle = async () => {
    if (!toggling) return;
    const { discount, isActive } = toggling;

    setToggleState({ busy: true, error: "" });
    try {
      const updated = await updateDiscount(discount.id, { isActive });
      reset();
    } catch (err) {
      setToggleState({ busy: false, error: err.message });
    }
  };

  const [discSummary, setDiscSummary] = useState(null);

  useEffect(() => {
    fetchDiscountSummary()
      .then(setDiscSummary)
      .catch((err) => console.error("Error loading discount summary:", err));
  }, []);

  const activeDiscCount = discSummary?.activeDiscounts ?? activeCount;
  const totalDiscCount = discSummary?.totalDiscounts ?? discounts.length;
  const usageCountVal = discSummary?.usageCount ?? 0;
  const impactVal = discSummary?.revenueImpact ?? 0;

  return (
    <AdminLayout
      title="Discounts"
      subtitle="Coupons and automatic checkout promotions."
      action={
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="rounded-xl bg-cream px-5 py-2.5 text-sm font-medium tracking-wide text-ink transition-all hover:bg-sand"
        >
          + New discount
        </button>
      }
    >
      {loading && discounts.length === 0 && (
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
              label="Active discounts"
              value={activeDiscCount}
              hint={`Of ${totalDiscCount} total`}
              accent="#34d399"
              icon={STAT_ICON.active}
            />
            <StatCard
              label="Usage"
              value={formatCount(usageCountVal)}
              hint="Total times used"
              accent="#3987e5"
              icon={STAT_ICON.redemptions}
            />
            <StatCard
              label="Revenue impact"
              value={formatPrice(impactVal)}
              title={formatPrice(impactVal)}
              hint="Discount given all-time"
              accent="#c98500"
              icon={STAT_ICON.impact}
              highlight
            />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            {/* Type Filter Dropdown - Left */}
            <div className="relative">
              <label className="sr-only" htmlFor="discount-type-filter">
                Filter by type
              </label>
              <FilterDropdown
                id="discount-type-filter"
                value={typeFilter}
                onChange={setTypeFilter}
                options={[
                  { value: "all", label: "All types" },
                  ...DISCOUNT_TYPES.map((type) => ({
                    value: type.key,
                    label: type.label,
                  })),
                ]}
                placeholder="All types"
                variant="filter"
              />
            </div>

            {/* Search - Right */}
            <div className="relative max-w-xs flex-1">
              <label className="sr-only" htmlFor="discount-search">
                Search discounts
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
                id="discount-search"
                type="search"
                value={search || ""}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or code"
                className="w-full rounded-full border border-white/10 bg-white/[0.02] py-2 pl-11 pr-4 text-sm font-light text-cream placeholder-mist/50 transition-colors focus:border-sand/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.02]">
            <div
              className={`${ROW_GRID} items-center gap-2 lg:gap-4 border-b border-white/10 bg-white/[0.03] px-3 lg:px-4 py-2.5 text-[0.55rem] lg:text-[0.6rem] uppercase tracking-[0.08em] lg:tracking-[0.15em] text-mist/60`}
            >
              <span>Discount</span>
              <span className="text-center">Type</span>
              <span className="text-center">Code</span>
              <span className="text-center">Value</span>
              <span className="text-center">Min Order</span>
              <span className="text-center">Usage</span>
              <span className="text-center">Status</span>
              <span className="text-center">Dates</span>
              <span className="text-center">Actions</span>
            </div>

            {discounts.length === 0 && !loading ? (
              <p className="px-4 py-14 text-center text-sm font-light text-mist/70">
                No discounts found matching criteria.
              </p>
            ) : (
              <ul>
                {discounts.map((discount) => (
                  <DiscountRow
                    key={discount.id}
                    discount={discount}
                    onEdit={() => setEditing(discount.id)}
                    onToggle={(next) => handleToggle(discount, next)}
                    onDelete={() => {
                      const status = discountStatus(discount);
                      if (status === "active") {
                        setDeleting(discount);
                        setDeleteState({
                          busy: false,
                          error:
                            "Cannot delete an active discount. Please deactivate it first.",
                        });
                        return;
                      }
                      setDeleting(discount);
                      setDeleteState({ busy: false, error: "" });
                    }}
                  />
                ))}
              </ul>
            )}
            {loading && discounts.length > 0 && (
              <div className="py-4 text-center text-xs font-light text-mist/60 animate-pulse">
                Loading more discounts...
              </div>
            )}
            <div ref={sentinelRef} className="h-1" aria-hidden="true" />
          </div>
        </>
      )}

      {editing && (
        <DiscountEditor
          key={editing}
          discount={editingDiscount}
          takenCodes={takenCodes}
          onSave={handleSave}
          onDismiss={() => setEditing(null)}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title={`Delete ${deleting.name}?`}
          body="This removes the discount for good. Orders that already used it keep the amount that came off."
          confirmLabel="Delete it"
          busy={deleteState.busy}
          error={deleteState.error}
          onConfirm={handleDelete}
          onDismiss={() => setDeleting(null)}
        />
      )}

      {toggling && (
        <ConfirmDialog
          title={`Deactivate "${toggling.discount.name}"?`}
          body={`This will turn off the discount. Customers won't be able to use it until you turn it back on.`}
          confirmLabel="Deactivate it"
          busy={toggleState.busy}
          error={toggleState.error}
          onConfirm={confirmToggle}
          onDismiss={() => {
            setToggling(null);
            setToggleState({ busy: false, error: "" });
          }}
        />
      )}
    </AdminLayout>
  );
}
