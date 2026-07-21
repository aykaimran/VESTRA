/**
 * Owns the JWT — the single place that reads and writes it.
 * Kept apart from api/auth.js so the axios instance can read the token
 * without the two modules importing each other.
 */

import { STORAGE_KEYS } from "../config";

const TOKEN_KEY = STORAGE_KEYS.token;

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}
