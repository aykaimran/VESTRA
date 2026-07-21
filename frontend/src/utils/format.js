/**
 * Display formatters for prices and dates, shared across components.
 * The locale is fixed to the catalogue's market rather than the visitor's —
 * see LOCALE in config.js.
 */

import { CURRENCY, LOCALE } from "../config";

const priceFormatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
});

export const formatPrice = (value) => priceFormatter.format(value);

const compactPriceFormatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
  notation: "compact",
  maximumFractionDigits: 1,
  // Without this a quiet period reads "Rs 0.0" and a small figure "Rs 12.0",
  // which look like a rounding bug rather than a number. Strips the decimal
  // only when it would be a zero, so "Rs 39.2K" keeps its precision.
  trailingZeroDisplay: "stripIfInteger",
});

export const formatCompactPrice = (value) =>
  compactPriceFormatter.format(value);

const countFormatter = new Intl.NumberFormat(LOCALE);

export const formatCount = (value) => countFormatter.format(value);

const dateFormatter = new Intl.DateTimeFormat(LOCALE, {
  day: "numeric",
  month: "short",
  year: "numeric",
});

export const formatDate = (value) =>
  value ? dateFormatter.format(new Date(value)) : "";
