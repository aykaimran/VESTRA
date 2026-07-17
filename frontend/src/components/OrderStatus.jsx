/**
 * The status chip, and the one definition of which statuses count as an order
 * still on its way.
 *
 * Shared by the order list and the order detail page rather than written twice:
 * the same order is shown in both places, and a status that reads `shipped` in
 * one and `Shipped` in the other is the kind of disagreement two copies drift
 * into on their own.
 *
 * IN_PROGRESS drives the list's tabs — what a customer means by "my current
 * orders". It deliberately does NOT decide whether the Cancel button appears:
 * the backend answers that per order with `canCancel`, because it is the one
 * enforcing it. The two sets agree today; only one of them is load-bearing.
 */

export const IN_PROGRESS = new Set(['pending', 'confirmed', 'processing', 'shipped'])

const STATUS_STYLES = {
  pending: 'border-white/15 text-mist',
  confirmed: 'border-sand/40 text-sand',
  processing: 'border-sand/40 text-sand',
  shipped: 'border-sand/40 text-sand',
  delivered: 'border-emerald-400/40 text-emerald-400',
  cancelled: 'border-red-400/40 text-red-400',
  refunded: 'border-red-400/40 text-red-400',
}

export default function StatusBadge({ status }) {
  return (
    <span
      className={`shrink-0 rounded-full border px-3 py-1 text-[0.6rem] uppercase tracking-[0.15em] ${STATUS_STYLES[status] ?? 'border-white/15 text-mist'
        }`}>
      {status}
    </span>
  )
}
