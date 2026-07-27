/**
 * Holds the signed-in user and mirrors it to localStorage so a refresh does not
 * sign the user out. What is stored here decides only what the UI shows — the
 * backend enforces real access by verifying the token on every protected route.
 */

import { createContext, useContext, useEffect, useState } from "react";
import { getToken, setToken, me } from "../api/auth";
import { STORAGE_KEYS } from "../config";

const AuthContext = createContext(null);
const STORAGE_KEY = STORAGE_KEYS.user;

function readStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  useEffect(() => {
    if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    else localStorage.removeItem(STORAGE_KEY);
  }, [user]);

  useEffect(() => {
    if (!getToken()) {
      setUser(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    me() //this is a request to the backend to get the user data for the current token. If the token is invalid, it will throw an error and we will clear the user and token.
      .then((data) => {
        if (cancelled) return; //means the component was unmounted before the request completed
        setUser(data.user);
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setToken(null);
        setUser(null);
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = (userData, token) => {
    setToken(token);
    setUser(userData);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
  };

  const updateUser = (userData) => {
    setUser(userData);
  };

  const isAdmin = user?.role === "admin";

  return (
    <AuthContext.Provider
      value={{ user, isAdmin, loading, login, logout, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
