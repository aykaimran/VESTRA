/**
 * The checkout page, at /checkout — where to send it, then confirm.
 *
 * There is no payment step, so this is the last page of the purchase: pressing
 * Confirm order places it. The summary beside the form is read from CartContext
 * and is only a picture of what is being bought — the price the customer is
 * actually charged is computed by the server from the catalogue, and the two can
 * legitimately disagree if something was repriced while it sat in the cart.
 *
 * How the form gets filled depends on whether the customer has ordered before:
 *
 *   - Never ordered — it is seeded from whatever address they gave at signup,
 *     which is often nothing, so the first checkout is mostly typed.
 *   - Ordered before — it starts empty and the last order's details are offered
 *     above it instead, filled in only if they say yes.
 *
 * The offer is deliberately a question rather than a silent prefill. Placing an
 * order also copies its details onto the account (see the backend's
 * orderController), so a returning customer's saved address and their last
 * order's address are the same thing — seeding the form from the account would
 * be autofilling from the last order without admitting it, and a form that
 * fills itself is one a customer can post a stale address from without ever
 * having read it. Asking costs the one click that makes them read it.
 *
 * Reachable only when signed in and holding something — both are redirects
 * rather than errors, because there is nothing to say to someone standing on a
 * checkout with no cart that /cart does not say better. Cart.jsx is where a
 * signed-out visitor gets told to log in; it does not send them here.
 */

import { useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { placeOrder, fetchLastOrder } from '../api/orders'
import { formatPrice } from '../lib/format'
import TextField from './TextField'

const MAX_LENGTHS = {
  fullName: 255,
  phone: 50,
  address: 255,
  city: 100,
  state: 100,
  postalCode: 20,
}

const EMPTY_VALUES = {
  fullName: '',
  phone: '',
  address: '',
  city: '',
  state: '',
  postalCode: '',
}

const accountValues = (user) => ({
  fullName: user?.Name ?? '',
  phone: user?.Phone ?? '',
  address: user?.Address ?? '',
  city: user?.City ?? '',
  state: user?.State ?? '',
  postalCode: user?.['Postal Code'] ?? '',
})

const lastOrderValues = (order) => ({
  fullName: order.name ?? '',
  phone: order.phone ?? '',
  address: order.address ?? '',
  city: order.city ?? '',
  state: order.state ?? '',
  postalCode: order.postalCode ?? '',
})

function OrderSummary({ items, subtotal }) {
  return (
    <div className="rounded-lg border border-white/10 bg-stone/60 p-6">
      <h2 className="text-xs font-medium uppercase tracking-wider text-mist">Order summary</h2>

      <ul className="mt-5 space-y-4">
        {items.map((line) => (
          <li key={line.variantId} className="flex justify-between gap-4 text-sm font-light">
            <span className="min-w-0 text-sand">
              {line.name}
              <span className="text-mist"> × {line.quantity}</span>
            </span>
            <span className="shrink-0 tabular-nums text-cream">
              {formatPrice(line.price * line.quantity)}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex items-baseline justify-between border-t border-white/10 pt-4">
        <span className="text-sm font-light text-mist">Total</span>
        <span className="text-lg font-light tabular-nums text-cream">{formatPrice(subtotal)}</span>
      </div>
    </div>
  )
}

function LastOrderOffer({ order, onUse, onDismiss }) {
  const who = [order.name, order.phone].filter(Boolean).join(' · ')

  return (
    <div className="rounded-lg border border-sand/25 bg-sand/[0.04] p-5">
      <h2 className="text-sm font-medium text-cream">Use the details from your last order?</h2>
      <p className="mt-1 text-xs font-light text-mist">
        Where we sent order {order.orderNo}.
      </p>

      <address className="mt-4 text-sm font-light not-italic leading-relaxed text-sand">
        {who && (
          <>
            {who}
            <br />
          </>
        )}
        {order.address}
        <br />
        {order.city}, {order.state} {order.postalCode}
      </address>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onUse}
          className="rounded-full bg-cream px-5 py-2 text-xs font-medium tracking-wide text-ink transition-colors hover:bg-sand"
        >
          Yes, use these
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-full border border-white/15 px-5 py-2 text-xs font-medium tracking-wide text-mist transition-colors hover:border-cream/60 hover:text-cream"
        >
          Enter new details
        </button>
      </div>
    </div>
  )
}

function Confirmation({ order }) {
  return (
    <div className="flex flex-col items-center py-24 text-center">
      <h1 className="font-sans text-3xl font-extralight tracking-tight text-cream sm:text-4xl">
        Order confirmed
      </h1>
      <p className="mt-4 text-sm font-light text-mist">
        Thank you. We&rsquo;ll send it to the address you gave us.
      </p>

      <dl className="mt-8 w-full max-w-xs space-y-3 rounded-lg border border-white/10 bg-stone/60 p-6 text-sm font-light">
        <div className="flex justify-between gap-4">
          <dt className="text-mist">Order number</dt>
          <dd className="text-cream">{order.orderNo}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-mist">Total</dt>
          <dd className="tabular-nums text-cream">{formatPrice(order.total)}</dd>
        </div>
      </dl>

      <Link
        to="/"
        className="mt-8 rounded-full border border-cream/80 px-6 py-2.5 text-sm font-medium tracking-wide text-cream transition-colors hover:bg-cream hover:text-ink"
      >
        Continue shopping
      </Link>
    </div>
  )
}

export default function Checkout() {
  const { user } = useAuth()
  const { items, subtotal, clear } = useCart()
  const [values, setValues] = useState(EMPTY_VALUES)
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ loading: false, error: '' })
  const [order, setOrder] = useState(null)
  const [lastOrder, setLastOrder] = useState(null)
  const [offer, setOffer] = useState('open')

  const edited = useRef(false)

  const userRef = useRef(user)
  userRef.current = user

  useEffect(() => {
    let cancelled = false

    fetchLastOrder().then((found) => {
      if (cancelled) return
      if (found) setLastOrder(found)
      else if (!edited.current) setValues(accountValues(userRef.current))
    })

    return () => {
      cancelled = true
    }
  }, [])

  const handleUseLastOrder = () => {
    setValues(lastOrderValues(lastOrder))
    setErrors({})
    setOffer('used')
  }

  const validate = ({ fullName, address, city, state, postalCode }) => {
    const next = {}
    if (!fullName.trim()) next.fullName = 'Full name is required.'
    else if (fullName.trim().length < 2)
      next.fullName = 'Full name must be at least 2 characters.'
    if (!address.trim()) next.address = 'Address is required.'
    if (!city.trim()) next.city = 'City is required.'
    if (!state.trim()) next.state = 'State is required.'
    if (!postalCode.trim()) next.postalCode = 'Postal code is required.'

    return next
  }

  const handleChange = (e) => {
    const { id, value } = e.target
    edited.current = true
    setValues((prev) => ({ ...prev, [id]: value }))
    setErrors((prev) => (prev[id] ? { ...prev, [id]: undefined } : prev))
    setStatus((prev) => (prev.error ? { ...prev, error: '' } : prev))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = validate(values)
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setStatus({ loading: true, error: '' })
    try {
      const placed = await placeOrder({
        name: values.fullName.trim(),
        phone: values.phone.trim(),
        address: values.address.trim(),
        city: values.city.trim(),
        state: values.state.trim(),
        postalCode: values.postalCode.trim(),
        items: items.map((line) => ({ variantId: line.variantId, quantity: line.quantity })),
      })
      setOrder(placed)
      clear()
    } catch (err) {
      setStatus({ loading: false, error: err.message })
    }
  }

  if (!user) return <Navigate to="/login" replace />
  if (order) {
    return (
      <main className="mx-auto max-w-5xl px-6 pb-24 pt-24 md:pt-28 lg:px-10">
        <Confirmation order={order} />
      </main>
    )
  }

  if (items.length === 0) return <Navigate to="/cart" replace />

  return (
    <main className="mx-auto max-w-5xl px-6 pb-24 pt-24 md:pt-28 lg:px-10">
      <h1 className="font-sans text-3xl font-extralight tracking-tight text-cream sm:text-4xl">
        Checkout
      </h1>
      <p className="mt-2 text-sm font-light text-mist">
        Confirm your delivery details. We&rsquo;ll save them to your account for next time.
      </p>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          {lastOrder && offer === 'open' && (
            <LastOrderOffer
              order={lastOrder}
              onUse={handleUseLastOrder}
              onDismiss={() => setOffer('dismissed')}
            />
          )}

          {lastOrder && offer === 'used' && (
            <p className="text-xs font-light text-mist">
              Filled from order {lastOrder.orderNo}. Change anything below before confirming.
            </p>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <TextField
              id="fullName"
              label="Full Name"
              type="text"
              autoComplete="name"
              maxLength={MAX_LENGTHS.fullName}
              value={values.fullName}
              onChange={handleChange}
              error={errors.fullName}
            />
            <TextField
              id="phone"
              label="Phone (optional)"
              type="tel"
              autoComplete="tel"
              maxLength={MAX_LENGTHS.phone}
              value={values.phone}
              onChange={handleChange}
              error={errors.phone}
            />
            <TextField
              id="address"
              label="Address"
              type="text"
              autoComplete="street-address"
              maxLength={MAX_LENGTHS.address}
              value={values.address}
              onChange={handleChange}
              error={errors.address}
            />

            <div className="grid gap-5 sm:grid-cols-2">
              <TextField
                id="city"
                label="City"
                type="text"
                autoComplete="address-level2"
                maxLength={MAX_LENGTHS.city}
                value={values.city}
                onChange={handleChange}
                error={errors.city}
              />
              <TextField
                id="state"
                label="State"
                type="text"
                autoComplete="address-level1"
                maxLength={MAX_LENGTHS.state}
                value={values.state}
                onChange={handleChange}
                error={errors.state}
              />
            </div>

            <TextField
              id="postalCode"
              label="Postal Code"
              type="text"
              autoComplete="postal-code"
              maxLength={MAX_LENGTHS.postalCode}
              value={values.postalCode}
              onChange={handleChange}
              error={errors.postalCode}
            />

            {status.error && (
              <p
                role="alert"
                className="rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
              >
                {status.error}
              </p>
            )}

            <button
              type="submit"
              disabled={status.loading}
              className="w-full rounded-full bg-cream py-3.5 text-sm font-medium tracking-wide text-ink transition-colors hover:bg-sand disabled:cursor-not-allowed disabled:opacity-60"
            >
              {status.loading ? 'Placing order…' : 'Confirm order'}
            </button>

            <p className="text-center text-xs font-light text-mist">
              No payment is taken. You pay on delivery.
            </p>
          </form>
        </div>

        <aside className="lg:order-last">
          <OrderSummary items={items} subtotal={subtotal} />
          <Link
            to="/cart"
            className="mt-4 block text-center text-xs font-light text-mist underline underline-offset-4 transition-colors hover:text-cream"
          >
            Edit cart
          </Link>
        </aside>
      </div>
    </main>
  )
}
