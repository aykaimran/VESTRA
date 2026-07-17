/**
 * A single order, at /orders/:id — what you bought, where it went, and the one
 * thing you can still do about it.
 *
 * Fetched by id rather than handed down from the list, so the page survives a
 * refresh and a pasted link. That the id in the URL is someone else's order is
 * not this page's problem to solve: the backend scopes every lookup to the
 * token's user and answers 404, which arrives here as an ordinary error.
 *
 * Cancelling is asked twice. The first click only opens the question — an order
 * cannot be un-cancelled, and a destructive button that fires on one click sits
 * exactly where "View details" sat on the previous page. The offer follows
 * Checkout's LastOrderOffer rather than a window.confirm: same page, same
 * styling, and it can say what it is about to do.
 *
 * `canCancel` comes from the backend and decides only whether the button is
 * drawn. The rule is enforced there, so an order delivered while this page sat
 * open still shows the button, and pressing it gets the server's refusal — which
 * is the honest outcome, and why cancel failures render as an error next to the
 * order rather than a redirect.
 */

import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { fetchOrder, cancelOrder } from '../api/orders'
import { formatPrice, formatDate } from '../lib/format'
import StatusBadge from './OrderStatus'

function PageSkeleton() {
  return (
    <div className="mt-8 space-y-4">
      <div className="h-8 w-1/3 rounded bg-stone/80" />
      <div className="h-64 rounded-lg border border-white/10 bg-stone/60" />
    </div>
  )
}

function OrderLine({ item }) {
  return (
    <li className="flex gap-5 border-b border-white/10 py-6">
      <Link
        to={`/products/${item.productId}`}
        className="h-32 w-24 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-stone/60"
      >
        {item.image ? (
          <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-[0.55rem] uppercase tracking-[0.15em] text-mist">
            No image
          </div>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          to={`/products/${item.productId}`}
          className="text-sm font-light leading-snug text-cream transition-colors hover:text-sand"
        >
          {item.name}
        </Link>
        <p className="mt-1.5 text-xs font-light text-mist">
          {[item.colour, item.size].filter(Boolean).join(' · ')}
        </p>
        <p className="mt-1.5 text-sm font-light text-sand">
          {formatPrice(item.price)}
          <span className="text-mist"> × {item.quantity}</span>
        </p>
      </div>

      <p className="shrink-0 text-sm font-light tabular-nums text-cream">
        {formatPrice(item.price * item.quantity)}
      </p>
    </li>
  )
}

function CancelOffer({ order, busy, onConfirm, onDismiss }) {
  return (
    <div className="rounded-lg border border-red-400/40 bg-red-400/[0.06] p-5">
      <h2 className="text-sm font-medium text-cream">Cancel this order?</h2>
      <p className="mt-1 text-xs font-light text-mist">
        Order {order.orderNo} won&rsquo;t be sent, and the items go back on sale. This can&rsquo;t
        be undone.
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="rounded-full bg-red-400 px-5 py-2 text-xs font-medium tracking-wide text-ink transition-colors hover:bg-red-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {busy ? 'Cancelling…' : 'Yes, cancel it'}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          disabled={busy}
          className="rounded-full border border-white/15 px-5 py-2 text-xs font-medium tracking-wide text-mist transition-colors hover:border-cream/60 hover:text-cream disabled:cursor-not-allowed disabled:opacity-60"
        >
          Keep the order
        </button>
      </div>
    </div>
  )
}

export default function OrderDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [order, setOrder] = useState(null)
  const [status, setStatus] = useState({ loading: true, error: '' })
  const [asking, setAsking] = useState(false)
  const [cancelling, setCancelling] = useState({ busy: false, error: '' })

  useEffect(() => {
    let ignore = false
    setStatus({ loading: true, error: '' })

    fetchOrder(id)
      .then((data) => {
        if (ignore) return
        setOrder(data)
        setStatus({ loading: false, error: '' })
      })
      .catch((err) => {
        if (ignore) return
        setStatus({ loading: false, error: err.message })
      })

    return () => {
      ignore = true
    }
  }, [id])

  const handleCancel = async () => {
    setCancelling({ busy: true, error: '' })
    try {
      const cancelled = await cancelOrder(id)
      // Only the status changes; keep the items and address already on screen.
      setOrder((prev) => ({ ...prev, status: cancelled.status, canCancel: false }))
      setAsking(false)
      setCancelling({ busy: false, error: '' })
    } catch (err) {
      setCancelling({ busy: false, error: err.message })
    }
  }

  if (!user) return <Navigate to="/login" replace />

  return (
    <main className="mx-auto max-w-5xl px-6 pb-24 pt-24 md:pt-28 lg:px-10">
      <Link
        to="/orders"
        className="text-[0.65rem] uppercase tracking-[0.2em] text-mist transition-colors hover:text-cream"
      >
        &larr; Back to your orders
      </Link>

      {status.loading && <PageSkeleton />}

      {status.error && (
        <p
          role="alert"
          className="mt-8 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
        >
          {status.error}
        </p>
      )}

      {!status.loading && !status.error && order && (
        <>
          <div className="mt-8 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-sans text-3xl font-extralight tracking-tight text-cream sm:text-4xl">
                {order.orderNo}
              </h1>
              <p className="mt-2 text-sm font-light text-mist">
                Placed {formatDate(order.placedAt)}
              </p>
            </div>
            <StatusBadge status={order.status} />
          </div>

          <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_20rem]">
            <div>
              <h2 className="text-xs font-medium uppercase tracking-wider text-mist">Items</h2>
              <ul className="mt-2 border-t border-white/10">
                {order.items.map((item) => (
                  <OrderLine key={item.id} item={item} />
                ))}
              </ul>

              <div className="mt-6 flex items-baseline justify-between">
                <span className="text-sm font-light text-mist">Total</span>
                <span className="text-lg font-light tabular-nums text-cream">
                  {formatPrice(order.total)}
                </span>
              </div>
            </div>

            <aside className="space-y-6">
              <div className="rounded-lg border border-white/10 bg-stone/60 p-6">
                <h2 className="text-xs font-medium uppercase tracking-wider text-mist">
                  Delivered to
                </h2>
                <address className="mt-4 text-sm font-light not-italic leading-relaxed text-sand">
                  {[order.name, order.phone].filter(Boolean).join(' · ')}
                  {(order.name || order.phone) && <br />}
                  {order.address}
                  <br />
                  {order.city}, {order.state} {order.postalCode}
                </address>
              </div>

              {order.canCancel &&
                (asking ? (
                  <CancelOffer
                    order={order}
                    busy={cancelling.busy}
                    onConfirm={handleCancel}
                    onDismiss={() => setAsking(false)}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setAsking(true)}
                    className="w-full rounded-full border border-red-400/40 py-3 text-sm font-medium tracking-wide text-red-400 transition-colors hover:bg-red-400/10"
                  >
                    Cancel order
                  </button>
                ))}

              {cancelling.error && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
                >
                  {cancelling.error}
                </p>
              )}

              {order.status === 'cancelled' && (
                <p className="text-xs font-light text-mist">
                  This order was cancelled. Nothing was charged.
                </p>
              )}
            </aside>
          </div>
        </>
      )}
    </main>
  )
}
