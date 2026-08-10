/**
 * The single configured axios instance every API module shares.
 *
 * Two interceptors carry the behaviour the hand-rolled fetch wrappers used to
 * repeat in each file
 */

import axios from "axios";

import { API_URL, STORAGE_KEYS } from "../config";
import { getToken, setToken } from "./token";

const NETWORK_ERROR = "Unable to reach the server. Please try again.";
const GENERIC_ERROR = "Something went wrong. Please try again.";

export const PUBLIC = { requireAuth: false };

const apiClient = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (config.requireAuth !== false && !token) {
    throw new Error("You are not signed in.");
  }
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response.data, // unwraps the data from the axios response and returns it directly to the caller

  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      setToken(null);
      localStorage.removeItem(STORAGE_KEYS.user);
      window.dispatchEvent(new Event("auth:unauthorized"));
    }
    if (!axios.isAxiosError(error)) throw error;
    if (!error.response) throw new Error(NETWORK_ERROR);
    const err = new Error(error.response.data?.message || GENERIC_ERROR);
    err.status = error.response.status;
    throw err;
  },
);
export default apiClient;
