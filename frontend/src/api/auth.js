/**
 * The only place in the app that talks to the auth API. Components call signup,
 * login and me from here and catch the thrown Error to display a message; they
 * never touch fetch directly.
 *
 * This module also owns the JWT: it is the single place that knows the storage
 * key, so callers pass tokens around rather than reading localStorage.
 *
 * Storing the token in localStorage keeps it readable by any script on the page
 * (an XSS bug can steal it). It is the pragmatic choice for a token returned in
 * a JSON body; an httpOnly cookie set by the server is the stronger option if
 * this ever guards something valuable.
 *
 * VITE_API_URL points at the backend (see .env.example); the fallback assumes
 * the backend is running locally on its default port.
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001'

const TOKEN_KEY = 'vestra_token'

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch { }
}

/**
 * Sends a request to an auth endpoint and unwraps the JSON response.
 *
 * Pass `auth: true` to attach the stored token as a Bearer header — required by
 * any protected route.
 *
 * Network failures and error statuses both surface as a thrown Error carrying a
 * message safe to show the user — the server's `message` when there is one, a
 * generic fallback otherwise.
 */
async function request(path, { method = 'POST', body, auth = false } = {}) {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'

  if (auth) {
    const token = getToken()
    if (!token) throw new Error('You are not signed in.')
    headers.Authorization = `Bearer ${token}`
  }

  let res
  try {
    res = await fetch(`${API_URL}/api/auth${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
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

/**
 * Registers a new account.
 *
 * Returns no token — signing up is not signing in; the user logs in afterwards.
 */
export function signup({ name, email, password }) {
  return request('/signup', { body: { name, email, password } })
}

/**
 * Authenticates an existing account.
 *
 * Resolves to `{ token, user }`. Pass both to AuthContext's login to persist the
 * session; the token is what actually proves who the user is to the backend.
 */
export function login({ email, password }) {
  return request('/login', { body: { email, password } })
}

/**
 * Fetches the signed-in user's record using the stored token.
 *
 * Throws if the token is missing, expired or rejected — treat any failure as
 * signed out.
 */
export function me() {
  return request('/me', { method: 'GET', auth: true })
}
