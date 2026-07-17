/**
 * Display formatters shared across components.
 *
 * Prices live here rather than in each component so a card and a detail page can
 * never disagree about how the same number is written. The backend sends `price`
 * as a plain number in PKR — the currency is the catalogue's, not the visitor's,
 * so the locale is fixed rather than read from the browser.
 */

const priceFormatter = new Intl.NumberFormat('en-PK', {
  style: 'currency',
  currency: 'PKR',
})

export const formatPrice = (value) => priceFormatter.format(value)
