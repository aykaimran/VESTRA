/**
 * Holds the signed-in user and mirrors it to localStorage so a refresh does not
 * sign the user out. What is stored here decides only what the UI shows — the
 * backend enforces real access by verifying the token on every protected route.
 */

import { createContext, useContext, useEffect, useState } from 'react'
import { getToken, setToken, me } from '../api/auth'
import { STORAGE_KEYS } from '../config'

const AuthContext = createContext(null)

const STORAGE_KEY = STORAGE_KEYS.user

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
