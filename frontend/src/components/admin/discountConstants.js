/**
 * Shared vocabulary for the discounts screen and its editor. The field names
 * match the admin API's JSON, which in turn maps onto the Discounts table.
 */

export const DISCOUNT_TYPES = [
  { key: "coupon", label: "Coupon code" },
  { key: "automatic", label: "Automatic sale" },
];

export const VALUE_TYPES = [
  { key: "percentage", label: "%" },
  { key: "fixed", label: "Rs" },
];

export const TYPE_TONES = {
  coupon: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  automatic: "border-violet-400/30 bg-violet-400/10 text-violet-300",
};

export const STATUS_TONES = {
  active: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
  scheduled: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  expired: "border-white/15 bg-white/5 text-mist/60",
  draft: "border-amber-400/40 bg-amber-400/10 text-amber-300",
};

export const STATUS_LABELS = {
  active: "Active",
  scheduled: "Scheduled",
  expired: "Expired",
  draft: "Draft",
};

export function discountStatus(discount, now = new Date()) {
  if (!discount.isActive) return "draft";
  if (!discount.startAt) return "draft";

  if (discount.usageLimit && discount.usageCount >= discount.usageLimit)
    return "expired";

  if (discount.endAt && new Date(discount.endAt) < now) return "expired";
  if (new Date(discount.startAt) > now) return "scheduled";
  return "active";
}

export const toDateInput = (value) =>
  value ? new Date(value).toISOString().slice(0, 10) : "";
