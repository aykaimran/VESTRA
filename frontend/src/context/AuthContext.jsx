/**
 *
 * Holds the signed-in user and mirrors it to localStorage so a refresh does not
 * sign the user out. State is seeded from storage on first render, which avoids
 * a flash of signed-out UI.
 *
 * The token that authorises API calls lives in api/auth.js; this context keeps
 * the two in step — logging out clears both.
 *
 * What is stored here still decides only what the UI shows, never what a user is
 * allowed to do: anyone can edit localStorage. The backend enforces access by
 * verifying the token's signature on every protected route (middleware/auth.js),
 * so the real boundary is there, not here.
 */

import { createContext, useContext, useEffect, useState } from 'react'
import { getToken, setToken, me } from '../api/auth'

const AuthContext = createContext(null)

const STORAGE_KEY = 'vestra_user'

function readStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)

  useEffect(() => {
    if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
    else localStorage.removeItem(STORAGE_KEY)
  }, [user])

  /**
   * Revalidates the stored session once on mount.
   *
   * The stored user survives a refresh but the token behind it expires, so a
   * returning visitor can look signed in while every API call 401s. Asking the
   * backend who the token belongs to resolves that: a rejection clears the
   * session, and a success refreshes the record in case it changed elsewhere.
   *
   * Runs only when a token exists, so a signed-out visitor makes no request.
   */
  useEffect(() => {
    if (!getToken()) {
      setUser(null)
      return
    }

    let cancelled = false
    me()
      .then((data) => {
        if (!cancelled) setUser(data.user)
      })
      .catch(() => {
        if (cancelled) return
        setToken(null)
        setUser(null)
      })

    return () => {
      cancelled = true
    }
  }, [])

  /** Starts a session from a successful login's `{ user, token }`. */
  const login = (userData, token) => {
    setToken(token)
    setUser(userData)
  }

  const logout = () => {
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
