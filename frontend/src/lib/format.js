/**
 * Display formatters for prices and dates, shared across components.
 * The locale is fixed to en-PK because the currency is the catalogue's,
 * not the visitor's.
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
