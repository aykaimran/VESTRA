/**
 * The cart page, at /cart — review items, change quantities, check out.
 * Reads everything from CartContext; the subtotal shown is display only, as the
 * server recomputes prices and stock at checkout.
 */

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { formatPrice } from '../lib/format'
import CartIcon from './CartIcon'

function QuantityStepper({ line, onChange }) {
  const atMax = line.quantity >= line.stock

  return (
    <div className="inline-flex items-center rounded-full border border-white/15">
      <button
        type="button"
        onClick={() => onChange(line.quantity - 1)}
        aria-label={`Decrease quantity of ${line.name}`}
        className="flex h-8 w-8 items-center justify-center rounded-full text-sand transition-colors hover:text-cream cursor-pointer"
      >
        &minus;
      </button>
      <span
        aria-live="polite"
        className="w-8 text-center text-sm font-light tabular-nums text-cream"
      >
        {line.quantity}
      </span>
      <button
        type="button"
        onClick={() => onChange(line.quantity + 1)}
        disabled={atMax}
        aria-label={`Increase quantity of ${line.name}`}
        title={atMax ? `Only ${line.stock} in stock` : undefined}
        className={`flex h-8 w-8 items-center justify-center rounded-full text-sand transition-colors hover:text-cream ${atMax ? 'cursor-default' : 'cursor-pointer'
          } disabled:text-mist/40`}
      >
        +
      </button>
    </div>
  )
}

function CartLine({ line, onChange, onRemove }) {
  return (
    <li className="flex gap-5 border-b border-white/10 py-6">
      <Link
        to={`/products/${line.productId}`}
        className="h-32 w-24 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-stone/60"
      >
        {line.image ? (
          <img src={line.image} alt={line.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-[0.55rem] uppercase tracking-[0.15em] text-mist">
            No image
          </div>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          to={`/products/${line.productId}`}
          className="text-sm font-light leading-snug text-cream transition-colors hover:text-sand cursor-pointer"
        >
          {line.name}
        </Link>
        <p className="mt-1.5 text-xs font-light text-mist">
          {[line.colour, line.size].filter(Boolean).join(' · ')}
        </p>

        <p className="mt-1.5 text-sm font-light text-sand">{formatPrice(line.price)}</p>

        <div className="mt-auto flex items-center gap-4 pt-4">
          <QuantityStepper line={line} onChange={onChange} />
          <button
            type="button"
            onClick={onRemove}
            className="text-xs font-light text-mist underline underline-offset-4 transition-colors hover:text-cream cursor-pointer"
          >
            Remove
          </button>
        </div>
      </div>

      <p className="shrink-0 text-sm font-light tabular-nums text-cream">
        {formatPrice(line.price * line.quantity)}
      </p>
    </li>
  )
}

function EmptyCart() {
  return (
    <div className="flex flex-col items-center py-24 text-center">
      <CartIcon className="h-16 w-16 text-mist/50" />
      <p className="mt-4 text-sm font-light text-mist">Your cart is empty.</p>
      <Link
        to="/"
        className="mt-6 rounded-full border border-cream/80 px-6 py-2.5 text-sm font-medium tracking-wide text-cream transition-colors hover:bg-cream hover:text-ink cursor-pointer"
      >
        Browse the collection
      </Link>
    </div>
  )
}

export default function Cart() {
  const { items, setQuantity, removeItem, clear, count, subtotal } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [needsLogin, setNeedsLogin] = useState(false)

  const handleCheckout = () => {
    if (!user) {
      setNeedsLogin(true)
      return
    }
    navigate('/checkout')
  }

  return (
    <main className="mx-auto max-w-5xl px-6 pb-24 pt-24 md:pt-28 lg:px-10">
      <h1 className="font-sans text-3xl font-extralight tracking-tight text-cream sm:text-4xl">
        Your cart
      </h1>
      {count > 0 && (
        <p className="mt-2 text-sm font-light text-mist">
          {count} {count === 1 ? 'item' : 'items'}
        </p>
      )}

      {items.length === 0 ? (
        <EmptyCart />
      ) : (
        <>
          <ul className="mt-8 border-t border-white/10">
            {items.map((line) => (
              <CartLine
                key={line.variantId}
                line={line}
                onChange={(quantity) => setQuantity(line.variantId, quantity)}
                onRemove={() => removeItem(line.variantId)}
              />
            ))}
          </ul>

          <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
            <button
              type="button"
              onClick={clear}
              className="self-start text-xs font-light text-mist underline underline-offset-4 transition-colors hover:text-cream cursor-pointer"
            >
              Clear cart
            </button>

            <div className="w-full sm:max-w-xs">
              <div className="flex items-baseline justify-between border-t border-white/10 pt-4">
                <span className="text-sm font-light text-mist">Subtotal</span>
                <span className="text-lg font-light tabular-nums text-cream">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                className="mt-5 w-full rounded-full bg-cream py-3.5 text-sm font-medium tracking-wide text-ink transition-colors hover:bg-sand cursor-pointer"
              >
                Checkout
              </button>

              {needsLogin && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
                >
                  Please log in to check out.{' '}
                  <Link
                    to="/login"
                    className="font-medium underline underline-offset-4 hover:text-cream cursor-pointer"
                  >
                    Log in
                  </Link>{' '}
                  or{' '}
                  <Link
                    to="/signup"
                    className="font-medium underline underline-offset-4 hover:text-cream cursor-pointer"
                  >
                    create an account
                  </Link>
                  .
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </main>
  )
}
