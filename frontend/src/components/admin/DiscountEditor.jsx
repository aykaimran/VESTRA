/**
 * The drawer a discount is written in, for both a new one and an existing one:
 * type, value, limits and schedule. Field names match the admin API's JSON.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { DISCOUNT_TYPES, VALUE_TYPES, toDateInput } from "./discountConstants";
import Toggle from "./Toggle";

const FIELD =
  "w-full rounded-lg border border-white/10 bg-ink/60 px-3 py-2.5 text-sm text-cream placeholder-mist/40 transition-colors focus:border-sand/60 focus:outline-none";
const LABEL =
  "mb-1.5 block text-[0.65rem] uppercase tracking-[0.15em] text-mist/70";
const HINT = "mt-1.5 text-xs font-light text-mist/50";
const OPTIONAL = "tracking-normal normal-case text-mist/40";

const TYPE_ICON = {
  coupon:
    "M9 6.75V15m6-6v8.25m.503 3.498l4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 00-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0z",
  automatic:
    "M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.746 3.746 0 0121 12z",
};

const blankValues = () => ({
  name: "",
  description: "",
  type: "coupon",
  code: "",
  valueType: "percentage",
  value: "",
  minOrderAmount: "",
  usageLimit: "",
  startAt: "",
  endAt: "",
  isActive: true,
});

const toForm = (discount) => ({
  name: discount.name ?? "",
  description: discount.description ?? "",
  type: discount.type,
  code: discount.code ?? "",
  valueType: discount.valueType,
  value: String(discount.value ?? ""),
  minOrderAmount:
    discount.minOrderAmount === null ? "" : String(discount.minOrderAmount),
  usageLimit: discount.usageLimit === null ? "" : String(discount.usageLimit),
  startAt: toDateInput(discount.startAt),
  endAt: toDateInput(discount.endAt),
  isActive: discount.isActive,
});

const orNull = (value) => (value === "" ? null : Number(value));

export default function DiscountEditor({
  discount,
  takenCodes = [],
  onSave,
  onDismiss,
}) {
  const isEdit = Boolean(discount);
  const firstFieldRef = useRef(null);

  const [values, setValues] = useState(() =>
    discount ? toForm(discount) : blankValues(),
  );
  const [status, setStatus] = useState({ saving: false, error: "" });

  const taken = useMemo(
    () => new Set(takenCodes.map((code) => code.toUpperCase())),
    [takenCodes],
  );

  const codeTaken = values.type === "coupon" && taken.has(values.code);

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
      if (event.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDismiss]);

  const set = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setStatus((prev) => (prev.error ? { ...prev, error: "" } : prev));
  };

  const fail = (error) => setStatus({ saving: false, error });

  const handleSubmit = async (event) => {
    event.preventDefault();

    const name = values.name.trim();
    const code = values.code.trim().toUpperCase();

    if (name.length < 2)
      return fail("Give the discount a name so it is recognisable in the list.");

    if (values.type === "coupon" && code.length < 3)
      return fail("A coupon needs a code for customers to enter at checkout.");
    if (values.type === "coupon" && taken.has(code))
      return fail(`${code} is already used by another discount. Pick another.`);

    if (!values.value || Number(values.value) <= 0)
      return fail("Set a discount value above zero.");

    if (values.valueType === "percentage" && Number(values.value) > 100)
      return fail("A percentage discount cannot be more than 100%.");

    if (values.startAt && values.endAt && values.endAt < values.startAt)
      return fail("The end date cannot fall before the start date.");

    setStatus({ saving: true, error: "" });

    try {
      await onSave({
        name,
        description: values.description.trim() || null,
        type: values.type,
        ...(values.type === "coupon" ? { code } : {}),
        valueType: values.valueType,
        value: Number(values.value),
        minOrderAmount: orNull(values.minOrderAmount),
        usageLimit: orNull(values.usageLimit),
        startAt: values.startAt || null,
        endAt: values.endAt || null,
        isActive: values.isActive,
      });
    } catch (error) {
      fail(error.message);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-ink/60 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="discount-editor-title"
        className="drawer-in flex h-full w-full max-w-lg flex-col overflow-hidden border-l border-white/10 bg-gradient-to-b from-stone/95 to-ink/95 shadow-2xl shadow-ink/50"
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-8 py-6">
          <div className="min-w-0">
            <h2
              id="discount-editor-title"
              className="truncate text-xl font-light text-cream"
            >
              {isEdit ? discount.name : "New discount"}
            </h2>
            {isEdit && (
              <p className="mt-1 text-sm font-light text-mist/60">
                Used {discount.usageCount}{" "}
                {discount.usageCount === 1 ? "time" : "times"}
              </p>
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

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 overflow-y-auto px-8 py-6">
            <fieldset>
              <legend className={LABEL}>Discount type</legend>
              <div className="grid grid-cols-2 gap-2">
                {DISCOUNT_TYPES.map((type) => {
                  const active = values.type === type.key;
                  return (
                    <button
                      key={type.key}
                      type="button"
                      onClick={() => set("type", type.key)}
                      aria-pressed={active}
                      className={`flex flex-col items-center gap-2 rounded-xl border px-3 py-4 text-xs font-light transition-colors ${
                        active
                          ? "border-sand/60 bg-sand/10 text-cream"
                          : "border-white/10 bg-white/[0.02] text-mist hover:border-white/25 hover:text-cream"
                      }`}
                    >
                      <svg
                        aria-hidden="true"
                        className="h-5 w-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.5}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d={TYPE_ICON[type.key]}
                        />
                      </svg>
                      {type.label}
                    </button>
                  );
                })}
              </div>
              <p className={HINT}>
                {values.type === "coupon"
                  ? "Customers enter a code at checkout to claim it."
                  : "Applies on its own, with no code to enter."}
              </p>
            </fieldset>

            <div className="mt-6">
              <label className={LABEL} htmlFor="discount-name">
                Name
              </label>
              <input
                id="discount-name"
                ref={firstFieldRef}
                value={values.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="Eid Collection Sale"
                className={FIELD}
              />
              <p className={HINT}>
                Only you see this. It labels the discount in the list.
              </p>
            </div>

            <div className="mt-6">
              <label className={LABEL} htmlFor="discount-description">
                Description <span className={OPTIONAL}>(optional)</span>
              </label>
              <textarea
                id="discount-description"
                rows={2}
                value={values.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="What this discount is for"
                className={`${FIELD} resize-y`}
              />
            </div>

            {values.type === "coupon" && (
              <div className="mt-6">
                <label className={LABEL} htmlFor="discount-code">
                  Coupon code
                </label>
                <input
                  id="discount-code"
                  value={values.code}
                  onChange={(e) =>
                    set("code", e.target.value.toUpperCase().replace(/\W/g, ""))
                  }
                  placeholder="EID26"
                  aria-invalid={codeTaken}
                  aria-describedby="discount-code-hint"
                  className={`${FIELD} font-mono tracking-[0.1em] ${
                    codeTaken ? "border-red-400/60 focus:border-red-400/60" : ""
                  }`}
                />
                <p
                  id="discount-code-hint"
                  className={
                    codeTaken
                      ? "mt-1.5 text-xs font-light text-red-400"
                      : HINT
                  }
                >
                  {codeTaken
                    ? `${values.code} is already used by another discount. Pick another.`
                    : "Letters and numbers only. Must be unique across discounts."}
                </p>
              </div>
            )}

            <div className="mt-6">
              <span className={LABEL}>Discount value</span>
              <div className="flex gap-2">
                <div className="flex shrink-0 gap-1 rounded-lg border border-white/10 bg-white/[0.02] p-1">
                  {VALUE_TYPES.map((kind) => (
                    <button
                      key={kind.key}
                      type="button"
                      onClick={() => set("valueType", kind.key)}
                      aria-pressed={values.valueType === kind.key}
                      aria-label={
                        kind.key === "percentage"
                          ? "Percentage off"
                          : "Fixed amount off"
                      }
                      className={`w-11 rounded-md py-1.5 text-sm font-light transition-colors ${
                        values.valueType === kind.key
                          ? "bg-white/10 text-cream"
                          : "text-mist hover:text-cream"
                      }`}
                    >
                      {kind.label}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  max={values.valueType === "percentage" ? 100 : undefined}
                  value={values.value}
                  onChange={(e) => set("value", e.target.value)}
                  aria-label="Discount value"
                  placeholder={values.valueType === "percentage" ? "15" : "1000"}
                  className={`${FIELD} tabular-nums`}
                />
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div>
                <label className={LABEL} htmlFor="discount-min-order">
                  Minimum order <span className={OPTIONAL}>(optional)</span>
                </label>
                <input
                  id="discount-min-order"
                  type="number"
                  min="0"
                  step="0.01"
                  value={values.minOrderAmount}
                  onChange={(e) => set("minOrderAmount", e.target.value)}
                  placeholder="No minimum"
                  className={`${FIELD} tabular-nums`}
                />
                <p className={HINT}>Subtotal needed to qualify.</p>
              </div>

              <div>
                <label className={LABEL} htmlFor="discount-usage-limit">
                  Usage limit <span className={OPTIONAL}>(optional)</span>
                </label>
                <input
                  id="discount-usage-limit"
                  type="number"
                  min="1"
                  value={values.usageLimit}
                  onChange={(e) => set("usageLimit", e.target.value)}
                  placeholder="Unlimited"
                  className={`${FIELD} tabular-nums`}
                />
                <p className={HINT}>Total redemptions allowed.</p>
              </div>
            </div>

            <div className="mt-6">
              <span className={LABEL}>Schedule</span>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    className="mb-1.5 block text-xs font-light text-mist/60"
                    htmlFor="discount-start"
                  >
                    Start
                  </label>
                  <input
                    id="discount-start"
                    type="date"
                    value={values.startAt}
                    onChange={(e) => set("startAt", e.target.value)}
                    className={`${FIELD} [color-scheme:dark]`}
                  />
                </div>
                <div>
                  <label
                    className="mb-1.5 block text-xs font-light text-mist/60"
                    htmlFor="discount-end"
                  >
                    End
                  </label>
                  <input
                    id="discount-end"
                    type="date"
                    value={values.endAt}
                    onChange={(e) => set("endAt", e.target.value)}
                    className={`${FIELD} [color-scheme:dark]`}
                  />
                </div>
              </div>
              <p className={HINT}>
                No start date leaves it a draft. No end date runs it until you
                turn it off.
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/10 pt-6">
              <div>
                <p className="text-sm font-light text-cream">Active</p>
                <p className="mt-0.5 text-xs font-light text-mist/50">
                  Turn on to make this live within its schedule.
                </p>
              </div>
              <Toggle
                checked={values.isActive}
                onChange={(next) => set("isActive", next)}
                label="Active"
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
                  : "Create discount"}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
