/**
 * Order history, at /orders — everything you have bought, newest first.
 *
 * The whole history arrives in one request and the tabs filter it in the
 * browser. There is no request per tab because there is nothing to fetch: the
 * orders are already here, a customer has tens of them rather than thousands,
 * and switching tabs is then instant and offline-safe. The backend's getOrders
 * has the note on when that stops being true.
 *
 * A tab renders even when it is empty, and says so. The alternative — hiding
 * tabs with nothing behind them — makes the row change shape as orders move
 * between statuses, and a customer looking for a cancelled order should be able
 * to see that they have none rather than wonder where the tab went.
 *
 * Cancelling lives on the detail page, not on these rows. This page is a list of
 * summaries; an irreversible action belongs where the customer can see the whole
 * order it applies to.
 *
 * Signed out is a redirect rather than an error: an order history is a page
 * about a session, so there is nothing to show and nothing to say. That is
 * unlike Cart.jsx, which does have something to show a signed-out visitor.
 */

import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { fetchOrders } from '../api/orders'
import { formatPrice, formatDate } from '../lib/format'
import StatusBadge, { IN_PROGRESS } from './OrderStatus'

const TABS = [
  { key: 'all', label: 'All', matches: () => true },
  { key: 'active', label: 'In progress', matches: (order) => IN_PROGRESS.has(order.status) },
  { key: 'delivered', label: 'Delivered', matches: (order) => order.status === 'delivered' },
  { key: 'cancelled', label: 'Cancelled', matches: (order) => order.status === 'cancelled' || order.status === 'refunded', },
]

const THUMBNAIL_LIMIT = 3
const countItems = (order) => order.items.reduce((total, item) => total + item.quantity, 0)

function ListSkeleton() {
  return (
    <div className="mt-8 space-y-4">
      {[0, 1, 2].map((row) => (
        <div key={row} className="h-40 rounded-lg border border-white/10 bg-stone/60" />
      ))}
    </div>
  )
}

function Thumbnails({ items }) {
  const shown = items.slice(0, THUMBNAIL_LIMIT)
  const hidden = items.length - shown.length

  return (
    <div className="flex items-center gap-3">
      {shown.map((item) => (
        <div
          key={item.id}
          className="h-20 w-16 shrink-0 overflow-hidden rounded-md border border-white/10 bg-stone/60"
        >
          {item.image ? (
            <img src={item.image} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-[0.5rem] uppercase tracking-[0.15em] text-mist">
              No image
            </div>
          )}
        </div>
      ))}
      {hidden > 0 && <span className="text-xs font-light text-mist">+{hidden} more</span>}
    </div>
  )
}

function OrderRow({ order }) {
  const items = countItems(order)

  return (
    <li className="rounded-lg border border-white/10 bg-stone/60 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-light text-cream">{order.orderNo}</p>
          <p className="mt-1 text-xs font-light text-mist">
            {formatDate(order.placedAt)} · {items} {items === 1 ? 'item' : 'items'}
          </p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <Thumbnails items={order.items} />

        <div className="text-right">
          <p className="text-xs font-light text-mist">Total</p>
          <p className="text-lg font-light tabular-nums text-cream">{formatPrice(order.total)}</p>
        </div>
      </div>

      <div className="mt-5 border-t border-white/10 pt-4">
        <Link
          to={`/orders/${order.id}`}
          className="text-xs font-light text-mist underline underline-offset-4 transition-colors hover:text-cream"
        >
          View details
        </Link>
      </div>
    </li>
  )
}

function NoOrders() {
  return (
    <div className="flex flex-col items-center py-24 text-center">
      <p className="text-sm font-light text-mist">You haven&rsquo;t placed an order yet.</p>
      <Link
        to="/"
        className="mt-6 rounded-full border border-cream/80 px-6 py-2.5 text-sm font-medium tracking-wide text-cream transition-colors hover:bg-cream hover:text-ink"
      >
        Browse the collection
      </Link>
    </div>
  )
}

export default function Orders() {
  const { user } = useAuth()
  const [orders, setOrders] = useState([])
  const [status, setStatus] = useState({ loading: true, error: '' })
  const [tab, setTab] = useState('all')

  useEffect(() => {
    let ignore = false
    setStatus({ loading: true, error: '' })

    fetchOrders()
      .then((data) => {
        if (ignore) return
        setOrders(data)
        setStatus({ loading: false, error: '' })
      })
      .catch((err) => {
        if (ignore) return
        setStatus({ loading: false, error: err.message })
      })

    return () => {
      ignore = true
    }
  }, [])

  if (!user) return <Navigate to="/login" replace />

  const active = TABS.find((entry) => entry.key === tab) ?? TABS[0]
  const shown = orders.filter(active.matches)

  return (
    <main className="mx-auto max-w-5xl px-6 pb-24 pt-24 md:pt-28 lg:px-10">
      <h1 className="font-sans text-3xl font-extralight tracking-tight text-cream sm:text-4xl">
        Your orders
      </h1>
      <p className="mt-2 text-sm font-light text-mist">
        Everything you&rsquo;ve ordered, newest first.
      </p>

      {status.loading && <ListSkeleton />}

      {status.error && (
        <p
          role="alert"
          className="mt-8 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
        >
          {status.error}
        </p>
      )}

      {!status.loading && !status.error && orders.length === 0 && <NoOrders />}

      {!status.loading && !status.error && orders.length > 0 && (
        <>
          <div className="mt-8 flex flex-wrap gap-2">
            {TABS.map((entry) => {
              const count = orders.filter(entry.matches).length
              const isActive = entry.key === tab

              return (
                <button
                  key={entry.key}
                  type="button"
                  onClick={() => setTab(entry.key)}
                  aria-pressed={isActive}
                  className={`rounded-full border px-4 py-2 text-sm font-light transition-colors ${isActive
                    ? 'border-cream bg-cream text-ink'
                    : 'border-white/15 text-sand hover:border-cream/60'
                    }`}
                >
                  {entry.label}
                  <span className={isActive ? 'text-ink/60' : 'text-mist'}> ({count})</span>
                </button>
              )
            })}
          </div>

          {shown.length === 0 ? (
            <p className="mt-8 text-sm font-light text-mist">
              No {active.label.toLowerCase()} orders.
            </p>
          ) : (
            <ul className="mt-6 space-y-4">
              {shown.map((order) => (
                <OrderRow key={order.id} order={order} />
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  )
}
