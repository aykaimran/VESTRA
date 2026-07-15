const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001'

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

  let data = {}
  try {
    data = await res.json()
  } catch {}

  if (!res.ok) {
    throw new Error(data.message || 'Something went wrong. Please try again.')
  }
  return data
}

export function signup({ name, email, password }) {
  return request('/signup', { name, email, password })
}

export function login({ email, password }) {
  return request('/login', { email, password })
}
