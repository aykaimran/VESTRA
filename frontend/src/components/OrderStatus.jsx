/**
 * The order status chip, plus the one definition of which statuses count
 * as still in progress. Shared by the order list and the detail page.
 */

export const IN_PROGRESS = new Set([
  "pending",
  "confirmed",
  "processing",
  "shipped",
]);

export const STATUS_STYLES = {
  pending: "border-white/15 text-mist",
  confirmed: "border-sand/40 text-sand",
  processing: "border-sand/40 text-sand",
  shipped: "border-sand/40 text-sand",
  delivered: "border-emerald-400/40 text-emerald-400",
  cancelled: "border-red-400/40 text-red-400",
  refunded: "border-red-400/40 text-red-400",
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`shrink-0 rounded-full border px-3 py-1 text-[0.6rem] uppercase tracking-[0.15em] ${
        STATUS_STYLES[status] ?? "border-white/15 text-mist"
      }`}
    >
      {status}
    </span>
  );
}
