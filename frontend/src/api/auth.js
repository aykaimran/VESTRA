/**
 * The only place in the app that talks to the auth API.
 * It also owns the JWT — the single place that knows the storage key.
 */

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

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

export function signup({ name, email, password }) {
  return request('/signup', { body: { name, email, password } })
}

export function login({ email, password }) {
  return request('/login', { body: { email, password } })
}

export function me() {
  return request('/me', { method: 'GET', auth: true })
}
