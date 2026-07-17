/**
 * The only place in the app that talks to the orders API.
 *
 * Kept apart from api/auth.js and api/products.js for the same reason those two
 * are apart from each other — this one is neither public nor about the session.
 * It does need the JWT, so it borrows the token from api/auth.js rather than
 * reading localStorage itself: that module owns the storage key.
 *
 * VITE_API_URL points at the backend (see .env.example); the fallback assumes
 * the backend is running locally on its default port.
 */

import { getToken } from './auth'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function placeOrder({ name, phone, address, city, state, postalCode, items }) {
  const token = getToken()
  if (!token) throw new Error('You are not signed in.')

  let res
  try {
    res = await fetch(`${API_URL}/api/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name, phone, address, city, state, postalCode, items }),
    })
  } catch {
    throw new Error('Unable to reach the server. Please try again.')
  }

  let data = {}
  try {
    data = await res.json()
  } catch { }

  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong. Please try again.')
  }
  return data.order
}
//for autofilling the form
export async function fetchLastOrder() {
  const token = getToken()
  if (!token) return null

  try {
    const res = await fetch(`${API_URL}/api/orders/last`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) return null

    const data = await res.json()
    return data.order ?? null
  } catch {
    return null
  }
}
