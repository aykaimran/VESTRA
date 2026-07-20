/**
 * The only place in the app that talks to the orders API.
 * Every endpoint is behind requireAuth, so each call sends the JWT
 * that the axios instance attaches.
 */

import api from './axios'

const AUTHED = { requireAuth: true }

export async function placeOrder({ name, phone, address, city, state, postalCode, items }) {
  const data = await api.post(
    '/api/orders',
    { name, phone, address, city, state, postalCode, items },
    AUTHED,
  )
  return data.order
}

export async function fetchOrders() {
  const data = await api.get('/api/orders', AUTHED)
  return data.orders ?? []
}

export async function fetchOrder(id) {
  const data = await api.get(`/api/orders/${id}`, AUTHED)
  return data.order
}

export async function cancelOrder(id) {
  const data = await api.patch(`/api/orders/${id}/cancel`, null, AUTHED)
  return data.order
}

export async function fetchLastOrder() {
  try {
    const data = await api.get('/api/orders/last', AUTHED)
    return data.order ?? null
  } catch {
    return null
  }
}
