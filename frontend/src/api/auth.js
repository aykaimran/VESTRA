/**
 * @file Client for the backend's /api/auth endpoints.
 *
 * The only place in the app that talks to the auth API. Components call signup
 * and login from here and catch the thrown Error to display a message; they
 * never touch fetch directly.
 *
 * VITE_API_URL points at the backend (see .env.example); the fallback assumes
 * the backend is running locally on its default port.
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001'

/**
 * POSTs a JSON body to an auth endpoint and unwraps the JSON response.
 *
 * Network failures and error statuses both surface as a thrown Error carrying a
 * message safe to show the user — the server's `message` when there is one, a
 * generic fallback otherwise.
 *
 * @param {string} path Endpoint path relative to /api/auth, e.g. '/login'.
 * @param {object} body Payload to serialise as JSON.
 * @returns {Promise<object>} The parsed response body.
 * @throws {Error} If the request cannot be sent or the status is not 2xx.
 */
async function request(path, body) {
  let res
  try {
    res = await fetch(`${API_URL}/api/auth${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('Unable to reach the server. Please try again.')
  }

  // Tolerate an empty or non-JSON body so a bare 500 still yields the fallback
  // message below instead of a parse error.
  let data = {}
  try {
    data = await res.json()
  } catch {}

  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong. Please try again.')
  }
  return data
}

/**
 * Registers a new account.
 *
 * @param {{ name: string, email: string, password: string }} credentials
 * @returns {Promise<{ message: string, user: object }>} The created user.
 * @throws {Error} With a displayable message on failure (e.g. email taken).
 */
export function signup({ name, email, password }) {
  return request('/signup', { name, email, password })
}

/**
 * Authenticates an existing account.
 *
 * Returns the user record but no token — pass `user` to AuthContext's login to
 * persist the session.
 *
 * @param {{ email: string, password: string }} credentials
 * @returns {Promise<{ message: string, user: object }>} The signed-in user.
 * @throws {Error} With a displayable message on failure (e.g. bad credentials).
 */
export function login({ email, password }) {
  return request('/login', { email, password })
}
