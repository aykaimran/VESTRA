/**
 * The only place in the app that talks to the auth API.
 * The JWT itself lives in api/token.js and is re-exported here so callers
 * still have one auth module to import from.
 */

import api from './axios'

export { getToken, setToken } from './token' //export used to prevent circular dependency between auth.js and token.js

export function signup({ name, email, password }) {
  return api.post('/api/auth/signup', { name, email, password })
}

export function login({ email, password }) {
  return api.post('/api/auth/login', { email, password })
}

export function me() {
  return api.get('/api/auth/me', { requireAuth: true })
}
