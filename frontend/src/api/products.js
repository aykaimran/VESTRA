/**
 * The only place in the app that talks to the catalogue API.
 *
 * Kept separate from api/auth.js because the two have different concerns: this
 * one is public and never touches the JWT, so there is no token to attach and
 * no storage key to own.
 *
 * VITE_API_URL points at the backend (see .env.example); the fallback assumes
 * the backend is running locally on its default port.
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function getProducts() {
  let res
  try {
    res = await fetch(`${API_URL}/api/products`)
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
  return data.products ?? []
}


export async function getProduct(id) {
  let res
  try {
    res = await fetch(`${API_URL}/api/products/${id}`)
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
  return data.product
}
