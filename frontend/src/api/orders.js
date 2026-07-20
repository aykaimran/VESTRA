/**
 * The only place in the app that talks to the orders API.
 * Every endpoint is behind requireAuth, so each call sends the JWT
 * borrowed from api/auth.js.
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
