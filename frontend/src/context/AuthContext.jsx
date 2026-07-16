/**
 * @file Auth session state, shared across the app via React context.
 *
 * Holds the signed-in user and mirrors it to localStorage so a refresh does not
 * sign the user out. State is seeded from storage on first render, which avoids
 * a flash of signed-out UI.
 *
 * This is client-side session state only: there is no token, and the backend
 * does not verify anything. It decides what the UI shows, not what a user is
 * allowed to do — treat it as a convenience, not a security boundary.
 */

import { createContext, useContext, useEffect, useState } from 'react'

const AuthContext = createContext(null)

const STORAGE_KEY = 'vestra_user'

/**
 * Reads the persisted user from localStorage.
 *
 * @returns {object|null} The stored user, or null if absent, corrupt, or if
 *   storage is unavailable (e.g. Safari private mode, which throws on access).
 */
function readStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/**
 * Provides auth state to the tree. Wrap the app in this once (see main.jsx).
 *
 * @param {{ children: React.ReactNode }} props
 * @returns {JSX.Element}
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)

  // Keep localStorage in step with state, including clearing it on logout.
  useEffect(() => {
    if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
    else localStorage.removeItem(STORAGE_KEY)
  }, [user])

  const login = (userData) => setUser(userData)
  const logout = () => setUser(null)

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

/**
 * Accesses the auth session.
 *
 * @returns {{ user: object|null, login: (user: object) => void, logout: () => void }}
 *   `user` is null when signed out. `login` stores the user returned by the API.
 * @throws {Error} If called outside an AuthProvider.
 */
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
