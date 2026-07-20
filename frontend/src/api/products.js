/**
 * The only place in the app that talks to the catalogue API.
 * These endpoints are public and never touch the JWT.
 */

import api from './axios'

export async function getProducts() {
  const data = await api.get('/api/products')
  return data.products ?? []
}

export async function getProduct(id) {
  const data = await api.get(`/api/products/${id}`)
  return data.product
}
