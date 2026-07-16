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

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001'

/**
 * Fetches the whole catalogue.
 *
 * Resolves to an array of products, each already flattened by the backend into
 * what a card needs: { id, name, description, category, price, image, colour,
 * size, stock }. `price` is a number in PKR and `image` is a root-relative path
 * (or null when the product has no photo).
 *
 * Network failures and error statuses both surface as a thrown Error carrying a
 * message safe to show the user — matching api/auth.js, so callers can treat
 * both modules the same way.
 */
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
