/**
 * The only place in the app that talks to the orders API.
 *
 * Kept apart from api/auth.js and api/products.js for the same reason those two
 * are apart from each other — this one is neither public nor about the session.
 * It does need the JWT, so it borrows the token from api/auth.js rather than
 * reading localStorage itself: that module owns the storage key.
 *
 * Every endpoint here is behind requireAuth, so every call sends the token and
 * every call fails the same three ways — no token, no server, or a message from
 * the backend. That is what `request` is: the shape each function below would
 * otherwise repeat verbatim. Errors carry the backend's own message when there
 * is one, because it is written for the customer ("Only 2 left of …") and is
 * better than anything this layer could say about a status code.
 *
 * VITE_API_URL points at the backend (see .env.example); the fallback assumes
 * the backend is running locally on its default port.
 */

import { getToken } from './auth'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

async function request(path, options = {}) {
  const token = getToken()
  if (!token) throw new Error('You are not signed in.')

  let res
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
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
  return data
}

export async function placeOrder({ name, phone, address, city, state, postalCode, items }) {
  const data = await request('/api/orders', {
    method: 'POST',
    body: JSON.stringify({ name, phone, address, city, state, postalCode, items }),
  })
  return data.order
}

export async function fetchOrders() {
  const data = await request('/api/orders')
  return data.orders ?? []
}

export async function fetchOrder(id) {
  const data = await request(`/api/orders/${id}`)
  return data.order
}

export async function cancelOrder(id) {
  const data = await request(`/api/orders/${id}/cancel`, { method: 'PATCH' })
  return data.order
}

export async function fetchLastOrder() {
  try {
    const data = await request('/api/orders/last')
    return data.order ?? null
  } catch {
    return null
  }
}
