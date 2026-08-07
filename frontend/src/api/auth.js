/**
 * The only place in the app that talks to the auth API.
 * The JWT itself lives in api/token.js and is re-exported here so callers
 * still have one auth module to import from.
 */

import apiClient, { PUBLIC } from "./axios";

export { getToken, setToken } from "./token"; //export used to prevent circular dependency between auth.js and token.js

export function signup({ name, email, password }) {
  return apiClient.post("/api/auth/signup", { name, email, password }, PUBLIC);
}

export function login({ email, password }) {
  return apiClient.post("/api/auth/login", { email, password }, PUBLIC);
}

export function me() {
  return apiClient.get("/api/auth/me");
}

export function updateProfile(data) {
  return apiClient.put("/api/auth/me", data);
}

export const googleAuth = (payload) =>
  apiClient.post("/api/auth/google", payload, PUBLIC).then((data) => data);

export function forgotPassword({ email }) {
  return apiClient.post("/api/auth/forgot-password", { email }, PUBLIC);
}

export function resetPassword({ email, secret, newPassword }) {
  return apiClient.post(
    "/api/auth/reset-password",
    { email, secret, newPassword },
    PUBLIC,
  );
}
