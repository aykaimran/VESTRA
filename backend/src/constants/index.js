/**
 * Pure business/application constants — no env reads, no I/O.
 * Import from here instead of from config when you need role names,
 * order statuses, stock thresholds, etc.
 */

export const API_PREFIX = "/api";

export const USER_ROLES = {
  ADMIN: "admin",
  CUSTOMER: "customer",
};

export const ORDER_STATUS = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  PROCESSING: "processing",
  SHIPPED: "shipped",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
  REFUNDED: "refunded",
};

// Derived order-status groups
export const ORDER_STATUSES = Object.values(ORDER_STATUS);
export const CANCELLABLE_STATUSES = [
  ORDER_STATUS.PENDING,
  ORDER_STATUS.CONFIRMED,
  ORDER_STATUS.PROCESSING,
  ORDER_STATUS.SHIPPED,
];
export const ACTIVE_STATUSES = [
  ORDER_STATUS.PENDING,
  ORDER_STATUS.CONFIRMED,
  ORDER_STATUS.PROCESSING,
  ORDER_STATUS.SHIPPED,
];
export const CLOSED_STATUSES = [ORDER_STATUS.CANCELLED, ORDER_STATUS.REFUNDED];
export const VOIDED_STATUSES = [ORDER_STATUS.CANCELLED, ORDER_STATUS.REFUNDED];

// Dashboard time-filter options
export const TIME_FILTERS = ["1d", "7d", "30d"];

export const STOCK_LEVELS = {
  OUT: "out",
  LOW: "low",
  OK: "ok",
};
export const LOW_STOCK_THRESHOLD = 5;

export const MAX_PAGINATION_LIMIT = 20;
export const AI_SEARCH_TOP_K = 20;

export const DISCOUNT_TYPES = {
  COUPON: "coupon",
  AUTOMATIC: "automatic",
};

export const DISCOUNT_VALUE_TYPES = {
  FIXED: "fixed",
  PERCENTAGE: "percentage",
};

export const UPLOAD_ALLOWED_TYPES = {
  "image/jpeg": ".jpeg",
  "image/png": ".png",
  "image/svg+xml": ".svg",
  "image/webp": ".webp",
};

export const GOOGLE_SCOPES = ["openid", "email", "profile"];

export const ORDER_FILTER_TYPES = {
  ALL: "all",
  ACTIVE: "active",
  CLOSED: "closed",
};

export const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "but",
  "in",
  "on",
  "at",
  "to",
  "for",
  "of",
  "with",
  "by",
  "from",
  "is",
  "are",
  "was",
  "were",
  "be",
  "been",
  "being",
  "have",
  "has",
  "had",
  "do",
  "does",
  "did",
  "will",
  "would",
  "could",
  "should",
  "may",
  "might",
  "shall",
  "can",
  "that",
  "this",
  "these",
  "those",
  "it",
  "its",
  "i",
  "me",
  "my",
  "we",
  "our",
  "you",
  "your",
  "he",
  "she",
  "his",
  "her",
  "they",
  "their",
  "what",
  "which",
  "who",
  "how",
  "about",
  "like",
  "some",
  "any",
  "all",
  "not",
  "no",
]);
