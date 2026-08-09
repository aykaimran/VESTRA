/**
 * The only place in the app that talks to the auth API.
 * The JWT itself lives in api/token.js and is re-exported here so callers
 * still have one auth module to import from.
 */

import apiClient, { PUBLIC } from "./axios";
import ENDPOINTS from "./endpoints";

export { getToken, setToken } from "./token";

export async function signup({ name, email, password }) {
  const response = await apiClient.post(
    ENDPOINTS.auth.signup.path,
    { name, email, password },
    PUBLIC,
  );
  return response;
}

export async function login({ email, password }) {
  const response = await apiClient.post(
    ENDPOINTS.auth.login.path,
    { email, password },
    PUBLIC,
  );
  return response;
}

export async function me() {
  const response = await apiClient.get(ENDPOINTS.auth.me.path);
  return response;
}

export async function updateProfile(data) {
  const response = await apiClient.put(ENDPOINTS.auth.updateProfile.path, data);
  return response;
}

export async function googleAuth(payload) {
  const response = await apiClient.post(
    ENDPOINTS.auth.google.path,
    payload,
    PUBLIC,
  );
  return response;
}

export async function forgotPassword({ email }) {
  const response = await apiClient.post(
    ENDPOINTS.auth.forgotPassword.path,
    { email },
    PUBLIC,
  );
  return response;
}

export async function resetPassword({ email, secret, newPassword }) {
  const response = await apiClient.post(
    ENDPOINTS.auth.resetPassword.path,
    { email, secret, newPassword },
    PUBLIC,
  );
  return response;
}
