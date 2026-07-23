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
import { formatCount, formatDate, formatPrice } from "../../utils/format";
import { useQueryState } from "../../utils/useQueryState";
import AdminLayout from "../../layouts/AdminLayout";
import StatCard from "./StatCard";
import ConfirmDialog from "./ConfirmDialog";
import DiscountEditor from "./DiscountEditor";
import Toggle from "./Toggle";
import {
  DISCOUNT_TYPES,
  STATUS_LABELS,
  STATUS_TONES,
  TYPE_TONES,
  discountStatus,
} from "./discountConstants";

const GRID =
  "grid items-center gap-2 grid-cols-[minmax(8rem,1.5fr)_6rem_7rem_5.5rem_5.5rem_7.5rem_4.5rem] xl:grid-cols-[minmax(9rem,1.5fr)_6rem_7rem_5.5rem_5.5rem_5rem_7.5rem_4.5rem]";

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
    : `${formatPrice(discount.value)} off`;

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
        className={`${GRID} group cursor-pointer px-4 py-3 transition-colors hover:bg-white/[0.04] focus:bg-white/[0.04] focus:outline-none`}
      >
        <div className="min-w-0">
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

        {discount.code ? (
          <span
            className="max-w-full justify-self-start truncate rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[0.6rem] tracking-[0.1em] text-sand"
            title={discount.code}
          >
            {discount.code}
          </span>
        ) : (
          <span
            className="text-sm font-light text-mist/40"
            title="Automatic sale: no code to enter"
          >
            —
          </span>
        )}

        <div className="min-w-0">
          <Pill tone={TYPE_TONES[discount.type]}>
            {typeLabel(discount.type)}
          </Pill>
        </div>

        <p
          className="min-w-0 truncate text-sm font-light text-cream"
          title={valueLabel(discount)}
        >
          {valueLabel(discount)}
        </p>

        <div>
          <Pill tone={STATUS_TONES[status]} dot>
            {STATUS_LABELS[status]}
          </Pill>
        </div>

        <p className="hidden truncate text-xs font-light tabular-nums text-mist/60 xl:block">
          <span className="text-cream">{formatCount(discount.usageCount)}</span>
          {discount.usageLimit
            ? ` / ${formatCount(discount.usageLimit)}`
            : " / ∞"}
        </p>

        <Schedule discount={discount} />

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              onDelete();
            }}
            aria-label={`Delete ${discount.name}`}
            className="rounded-md p-1 text-mist/40 opacity-0 transition-all hover:text-red-400 focus-visible:opacity-100 group-hover:opacity-100"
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
  const [editing, setEditing] = useState(null); // null | 'new' | discount id
  const [deleting, setDeleting] = useState(null);
  const [deleteState, setDeleteState] = useState({ busy: false, error: "" });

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
    if (!needle) return discounts;
    return discounts.filter(
      (discount) =>
        discount.name.toLowerCase().includes(needle) ||
        (discount.code ?? "").toLowerCase().includes(needle),
    );
  }, [discounts, search]);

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
    setEditing(null);
  };
  const handleToggle = async (discount, isActive) => {
    setDiscounts((prev) =>
      prev.map((d) => (d.id === discount.id ? { ...d, isActive } : d)),
    );
    try {
      const updated = await updateDiscount(discount.id, { isActive });
      setDiscounts((prev) =>
        prev.map((d) => (d.id === updated.id ? updated : d)),
      );
    } catch (err) {
      setDiscounts((prev) =>
        prev.map((d) =>
          d.id === discount.id ? { ...d, isActive: discount.isActive } : d,
        ),
      );
      toast.error(err.message);
    }
  };

  const handleDelete = async () => {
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
              label="Redemptions"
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

          <div className="mt-6 flex justify-end">
            <div className="relative">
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
                className="w-64 rounded-full border border-white/10 bg-white/[0.02] py-2 pl-11 pr-4 text-sm font-light text-cream placeholder-mist/50 transition-colors focus:border-sand/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
            <div
              className={`${GRID} border-b border-white/10 bg-white/[0.03] px-4 py-2.5 text-[0.6rem] uppercase tracking-[0.15em] text-mist/60`}
            >
              <span>Discount</span>
              <span>Code</span>
              <span>Type</span>
              <span>Value</span>
              <span>Status</span>
              <span className="hidden xl:block">Usage</span>
              <span>Dates</span>
              <span className="text-right">On</span>
            </div>

            {shown.length === 0 ? (
              <p className="px-4 py-14 text-center text-sm font-light text-mist/70">
                {discounts.length === 0
                  ? "No discounts yet. Use “New discount” to create the first one."
                  : "No discounts match that search."}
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
                      setDeleting(discount);
                      setDeleteState({ busy: false, error: "" });
                    }}
                  />
                ))}
              </ul>
            )}
          </div>

          <p className="mt-3 text-xs font-light text-mist/40">
            Select a discount to edit it. Status follows its schedule, a
            discount with no start date stays a draft. The switch shows which
            discounts are live right now, so a scheduled or expired one reads as
            off until its dates are changed.
          </p>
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
    </AdminLayout>
  );
}
