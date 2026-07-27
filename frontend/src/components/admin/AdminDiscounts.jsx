/**
 * The admin discounts screen, at /admin/discounts: coupon codes and automatic
 * sales. Selecting a row opens it in the same drawer a new one is written in.
 */
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import {
  fetchDiscounts,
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
import { useQueryState } from "../../utils/useQueryState";
import AdminLayout from "../../layouts/AdminLayout";
import StatCard from "./shared/StatCard";
import ConfirmDialog from "./shared/ConfirmDialog";
import DiscountEditor from "./DiscountEditor";
import Toggle from "./shared/Toggle";
import {
  DISCOUNT_TYPES,
  STATUS_LABELS,
  STATUS_TONES,
  TYPE_TONES,
  discountStatus,
} from "./discountConstants";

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

function Schedule({ discount }) {
  if (!discount.startAt)
    return <p className="text-xs font-light text-mist/40">Not scheduled</p>;

  return (
    <p className="whitespace-nowrap text-xs font-light leading-snug tabular-nums text-mist/60">
      <span className="block text-cream/80">
        {formatDate(discount.startAt)}
      </span>
      <span className="block">
        {discount.endAt ? `→ ${formatDate(discount.endAt)}` : "→ no end date"}
      </span>
    </p>
  );
}

function Pill({ tone, children, dot }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[0.65rem] font-light ${tone}`}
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
      <span className={`text-sm font-light tabular-nums ${color}`}>
        {getUsageText()}
      </span>
    </div>
  );
}

function DiscountRow({ discount, onEdit, onToggle, onDelete }) {
  const status = discountStatus(discount);
  const heldBySchedule =
    discount.isActive && (status === "scheduled" || status === "expired");

  const [copied, setCopied] = useState(false);

  const handleCopyCode = (event) => {
    event.stopPropagation();
    if (discount.code) {
      navigator.clipboard.writeText(discount.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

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
        className="group flex min-w-[960px] cursor-pointer items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.04] focus:bg-white/[0.04] focus:outline-none"
      >
        <div className="w-40 min-w-0 shrink-0">
          <p
            className="truncate text-sm font-light text-cream transition-colors group-hover:text-sand"
            title={discount.name}
          >
            {discount.name}
          </p>
          <p
            className="mt-0.5 truncate text-xs font-light text-mist/50"
            title={discount.description || undefined}
          >
            {discount.description || "No description"}
          </p>
        </div>
        <div className="flex w-24 shrink-0 justify-center">
          <Pill tone={TYPE_TONES[discount.type]}>
            {typeLabel(discount.type)}
          </Pill>
        </div>

        <div className="flex w-24 shrink-0 justify-center">
          {discount.code ? (
            <div className="group/code relative flex items-center gap-1">
              <span
                className="max-w-full truncate rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[0.6rem] tracking-[0.15em] text-sand"
                title={discount.code}
              >
                {discount.code}
              </span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-mist/40 transition-colors hover:text-sand hover:bg-white/5"
                aria-label={`Copy code ${discount.code}`}
                title="Copy code"
              >
                {copied ? (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    className="h-3 w-3 text-emerald-400"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4.5 12.75l6 6 9-13.5"
                    />
                  </svg>
                ) : (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.5}
                    className="h-3 w-3"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75"
                    />
                  </svg>
                )}
              </button>
            </div>
          ) : (
            <span
              className="text-sm font-light text-mist/40"
              title="Automatic sale: no code to enter"
            >
              —
            </span>
          )}
        </div>

        <p
          className="w-24 shrink-0 truncate text-center text-sm font-light text-cream"
          title={valueLabel(discount)}
        >
          {valueLabel(discount)}
        </p>

        <p
          className="w-24 shrink-0 truncate text-center text-sm font-light text-cream"
          title={
            discount.minOrderAmount
              ? `Min order amount: ${formatPrice(discount.minOrderAmount)}`
              : "No minimum order amount"
          }
        >
          {discount.minOrderAmount ? formatPrice(discount.minOrderAmount) : "—"}
        </p>

        <div className="flex w-24 shrink-0 justify-center">
          <UsageDisplay discount={discount} />
        </div>

        <div className="flex w-24 shrink-0 justify-center">
          <Pill tone={STATUS_TONES[status]} dot>
            {STATUS_LABELS[status]}
          </Pill>
        </div>

        <div className="flex w-32 shrink-0 justify-center">
          <Schedule discount={discount} />
        </div>

        <span className="w-16 shrink-0"></span>
        <div className="flex shrink-0 items-center gap-2  pr-3">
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
  const [discounts, setDiscounts] = useState([]);
  const [summary, setSummary] = useState({ redemptions: 0, impact: 0 });
  const [status, setStatus] = useState({ loading: true, error: "" });
  const [search, setSearch] = useQueryState("search");
  const [typeFilter, setTypeFilter] = useQueryState("type", "all");
  const [editing, setEditing] = useState(null); // null | 'new' | discount id
  const [deleting, setDeleting] = useState(null);
  const [deleteState, setDeleteState] = useState({ busy: false, error: "" });
  const [toggling, setToggling] = useState(null); // null | { discount, isActive }
  const [toggleState, setToggleState] = useState({ busy: false, error: "" });

  useEffect(() => {
    let ignore = false;

    fetchDiscounts()
      .then((data) => {
        if (ignore) return;
        setDiscounts(data.discounts);
        setSummary(data.summary);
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

  const activeCount = useMemo(
    () => discounts.filter((d) => discountStatus(d) === "active").length,
    [discounts],
  );

  const shown = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const type = typeFilter;

    return discounts.filter((discount) => {
      // Filter by type
      if (type !== "all" && discount.type !== type) {
        return false;
      }

      // Filter by search
      if (needle) {
        return (
          discount.name.toLowerCase().includes(needle) ||
          (discount.code ?? "").toLowerCase().includes(needle)
        );
      }

      return true;
    });
  }, [discounts, search, typeFilter]);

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
      setDiscounts((prev) =>
        prev.map((d) => (d.id === updated.id ? updated : d)),
      );
      toast.success(`${updated.name} updated.`);
    } else {
      const created = await createDiscount(payload);
      setDiscounts((prev) => [created, ...prev]);
      toast.success(`${created.name} created.`);
    }
  };

  const handleDelete = async () => {
    const discountStatus = discountStatus(deleting);
    if (discountStatus === "active") {
      setDeleteState({
        busy: false,
        error: "Cannot delete an active discount. Please deactivate it first.",
      });
      return;
    }
    setDeleteState({ busy: true, error: "" });
    try {
      await deleteDiscount(deleting.id);
      setDiscounts((prev) => prev.filter((d) => d.id !== deleting.id));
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
    setDiscounts((prev) =>
      prev.map((d) => (d.id === discount.id ? { ...d, isActive } : d)),
    );
    try {
      const updated = await updateDiscount(discount.id, { isActive });
      setDiscounts((prev) =>
        prev.map((d) => (d.id === updated.id ? updated : d)),
      );
      toast.success(`${updated.name} is now active.`);
    } catch (err) {
      setDiscounts((prev) =>
        prev.map((d) =>
          d.id === discount.id ? { ...d, isActive: discount.isActive } : d,
        ),
      );
      toast.error(err.message);
    }
  };

  const confirmToggle = async () => {
    if (!toggling) return;
    const { discount, isActive } = toggling;

    setToggleState({ busy: true, error: "" });
    setDiscounts((prev) =>
      prev.map((d) => (d.id === discount.id ? { ...d, isActive } : d)),
    );
    try {
      const updated = await updateDiscount(discount.id, { isActive });
      setDiscounts((prev) =>
        prev.map((d) => (d.id === updated.id ? updated : d)),
      );
      toast.success(`${updated.name} is now inactive.`);
      setToggling(null);
      setToggleState({ busy: false, error: "" });
    } catch (err) {
      setDiscounts((prev) =>
        prev.map((d) =>
          d.id === discount.id ? { ...d, isActive: discount.isActive } : d,
        ),
      );
      setToggleState({ busy: false, error: err.message });
    }
  };

  return (
    <AdminLayout
      title="Discounts"
      subtitle="Create coupon codes and automatic sales."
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
      {status.loading && (
        <div className="mt-6 space-y-2">
          {[0, 1, 2, 3, 4].map((row) => (
            <div
              key={row}
              className="h-14 animate-pulse rounded-lg border border-white/10 bg-stone/60"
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
              label="Active discounts"
              value={activeCount}
              hint={`Of ${discounts.length} total`}
              accent="#34d399"
              icon={STAT_ICON.active}
            />
            <StatCard
              label="Usage"
              value={formatCount(summary.redemptions)}
              hint="Total times used"
              accent="#3987e5"
              icon={STAT_ICON.redemptions}
            />
            <StatCard
              label="Revenue impact"
              value={formatPrice(summary.impact)}
              title={formatPrice(summary.impact)}
              hint="Discount given all-time"
              accent="#c98500"
              icon={STAT_ICON.impact}
              highlight
            />
          </div>

          <div className="mt-6 flex items-center justify-between gap-4">
            {/* Type Filter Dropdown - Left */}
            <div className="relative">
              <label className="sr-only" htmlFor="discount-type-filter">
                Filter by type
              </label>
              <select
                id="discount-type-filter"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="appearance-none rounded-full border border-white/10 bg-white/[0.02] py-2 pl-4 pr-10 text-sm font-light text-cream transition-colors focus:border-sand/60 focus:outline-none cursor-pointer"
              >
                <option value="all" className="bg-ink text-cream">
                  All types
                </option>
                {DISCOUNT_TYPES.map((type) => (
                  <option
                    key={type.key}
                    value={type.key}
                    className="bg-ink text-cream"
                  >
                    {type.label}
                  </option>
                ))}
              </select>
              <svg
                aria-hidden="true"
                viewBox="0 0 12 12"
                className="pointer-events-none absolute right-3 top-1/2 h-3 w-3 -translate-y-1/2 fill-none stroke-current stroke-[1.5] text-mist/50"
              >
                <path d="M2.5 4.5 6 8l3.5-3.5" strokeLinecap="round" />
              </svg>
            </div>

            {/* Search - Right */}
            <div className="relative flex-1 max-w-xs">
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
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name or code"
                className="w-full rounded-full border border-white/10 bg-white/[0.02] py-2 pl-11 pr-4 text-sm font-light text-cream placeholder-mist/50 transition-colors focus:border-sand/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border border-white/10 bg-white/[0.02]">
            <div className="flex min-w-[960px] items-center gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-2.5 text-[0.6rem] uppercase tracking-[0.15em] text-mist/60">
              <span className="w-40 shrink-0">Discount</span>
              <span className="w-24 shrink-0 text-center">Type</span>
              <span className="w-24 shrink-0 text-center">Code</span>
              <span className="w-24 shrink-0 text-center">Value (Rs)</span>
              <span className="w-24 shrink-0 text-center">Min Order</span>
              <span className="w-24 shrink-0 text-center">Usage</span>
              <span className="w-24 shrink-0 text-center">Status</span>
              <span className="w-32 shrink-0 text-center">Dates</span>
              <span className="w-16 shrink-0"></span>
              <span className="w-16 shrink-0 text-center">Active</span>
            </div>

            {shown.length === 0 ? (
              <p className="px-4 py-14 text-center text-sm font-light text-mist/70">
                {discounts.length === 0
                  ? "No discounts yet. Use “New discount” to create the first one."
                  : "No discounts match the current filters."}
              </p>
            ) : (
              <ul>
                {shown.map((discount) => (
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
