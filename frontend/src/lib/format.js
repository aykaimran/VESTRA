/**
 * Display formatters shared across components.
 *
 * Prices live here rather than in each component so a card and a detail page can
 * never disagree about how the same number is written. The backend sends `price`
 * as a plain number in PKR — the currency is the catalogue's, not the visitor's,
 * so the locale is fixed rather than read from the browser.
 *
 * Dates follow the same locale for consistency, but not the same reasoning: a
 * date is the customer's own — when they placed the order — so it is rendered in
 * their timezone, which `new Date` on an ISO string already does.
 */

const priceFormatter = new Intl.NumberFormat('en-PK', {
  style: 'currency',
  currency: 'PKR',
})

export const formatPrice = (value) => priceFormatter.format(value)

const dateFormatter = new Intl.DateTimeFormat('en-PK', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

export const formatDate = (value) => (value ? dateFormatter.format(new Date(value)) : '')
