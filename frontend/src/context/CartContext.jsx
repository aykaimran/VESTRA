/**
 * The shopping cart, held in the browser.
 *
 * There is no cart table in the database and no cart endpoint: a visitor can
 * fill a cart before they have an account, which is exactly why the checkout
 * button has to turn them away rather than the cart itself. So the cart lives in
 * localStorage, mirroring AuthContext's approach, and survives a refresh without
 * a round trip.
 *
 * A cart line is a VARIANT, not a product — a medium and a large of the same
 * kurta are two lines, because the variant is what carries the stock and the
 * photo. `variantId` is therefore the identity of a line.
 *
 * Each line stores a SNAPSHOT of the name, price and image rather than a
 * reference, so the cart renders without refetching every product. The tradeoff:
 * a price or stock level that changes after something is added goes stale here.
 * That is survivable while the cart is only ever displayed — but whenever
 * checkout is built, it MUST re-read price and stock from the database and never
 * trust these numbers, both because they may be stale and because localStorage
 * is user-editable. The same reasoning as AuthContext: what is stored here
 * decides what the UI shows, never what a user is allowed to do.
 *
 * The cart deliberately survives logout: it belongs to the browser, not the
 * session, and silently emptying someone's basket because they signed out would
 * lose their work.
 */

import { createContext, useContext, useEffect, useState } from 'react'

const CartContext = createContext(null)
const STORAGE_KEY = 'vestra_cart'

const isValidLine = (line) => Boolean(line) &&
  Number.isInteger(line.variantId) && //check if its valid int or not
  Number.isInteger(line.productId) &&
  typeof line.name === 'string' && //check if its valid string or not
  Number.isFinite(line.price) &&
  Number.isInteger(line.quantity) &&
  line.quantity > 0

function readStoredCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(isValidLine) : []
  } catch {
    return []
  }
}
const clampQuantity = (quantity, stock) => Math.max(1, Math.min(quantity, stock))

export function CartProvider({ children }) {
  const [items, setItems] = useState(readStoredCart)

  useEffect(() => {
    if (items.length > 0) localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    else localStorage.removeItem(STORAGE_KEY)
  }, [items])

  const addItem = (product, variant, quantity = 1) => {
    if (!product || !variant || variant.stock <= 0) return
    setItems((prev) => {
      const existing = prev.find((line) => line.variantId === variant.id)

      if (existing) {
        return prev.map((line) =>
          line.variantId === variant.id ? { ...line, quantity: clampQuantity(line.quantity + quantity, variant.stock) } : line
        )
      }
      return [
        ...prev,
        {
          variantId: variant.id,
          productId: product.id,
          name: product.name,
          price: product.price,
          image: variant.images?.[0] ?? null,
          colour: variant.colour,
          size: variant.size,
          stock: variant.stock,
          quantity: clampQuantity(quantity, variant.stock),
        },
      ]
    })
  }

  const setQuantity = (variantId, quantity) => {
    setItems((prev) => {
      if (quantity <= 0) return prev.filter((line) => line.variantId !== variantId)//if quantity is less, remove the line from the cart
      return prev.map((line) =>
        line.variantId === variantId ? { ...line, quantity: clampQuantity(quantity, line.stock) } : line
      )
    })
  }

  const removeItem = (variantId) => setItems((prev) => prev.filter((line) => line.variantId !== variantId))
  const clear = () => setItems([])
  const count = items.reduce((total, line) => total + line.quantity, 0)
  const subtotal = items.reduce((total, line) => total + line.price * line.quantity, 0)

  return (
    <CartContext.Provider
      value={{ items, addItem, setQuantity, removeItem, clear, count, subtotal }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within a CartProvider')
  return ctx
}
