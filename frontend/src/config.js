/**
 * App-wide constants — the values more than one module has to agree on.
 * Anything only one component cares about stays in that component.
 */

export const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";
export const BRAND_NAME = import.meta.env.VITE_BRAND_NAME || "VESTRA";
const STORAGE_PREFIX = "vestra_";
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

export const STORAGE_KEYS = {
  token: `${STORAGE_PREFIX}token`,
  user: `${STORAGE_PREFIX}user`,
  cart: `${STORAGE_PREFIX}cart`,
  checkoutDraft: `${STORAGE_PREFIX}checkout_draft`,
  scroll: `${STORAGE_PREFIX}scroll:`,
  adminSidebar: `${STORAGE_PREFIX}admin_sidebar`,
  coupon: `${STORAGE_PREFIX}applied_coupon`,
};

export const LOCALE = "en-PK";
export const CURRENCY = "PKR";
export const PAGE_LIMIT = 20;
export const SEARCH_DEBOUNCE_MS = 500;
