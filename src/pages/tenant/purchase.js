// Purchase inputs and API decimals have up to ten whole and four fractional digits.
const decimal = /^(?:\d{1,10}(?:\.\d{0,4})?|\.\d{1,4})$/

// Keep shorthand in the input while typing. The API requires digits on both sides of a decimal point.
function apiDecimal(value) {
  const text = String(value ?? '')
  if (text.startsWith('.')) return '0' + text
  if (text.endsWith('.')) return text.slice(0, -1)
  return text
}

export function purchaseFields(item) {
  return {
    item_name: item.item_name ?? '',
    base_unit: item.base_unit ?? 'kg',
    unit_cost: apiDecimal(item.unit_cost),
    received_qty: apiDecimal(item.received_qty),
    expiry_date: item.expiry_date || null,
  }
}

export function decimalError(value, quantity) {
  if (value === '') return '' // The required field handles empty input.
  if (!decimal.test(value)) return 'Enter a non-negative number with up to 10 whole digits and 4 decimal places.'
  if (quantity && Number(value) === 0) return 'Quantity must be greater than zero.'
  return ''
}

function scaled(value) {
  const [whole, fraction = ''] = String(value).split('.')
  return BigInt(whole + fraction.padEnd(4, '0'))
}

// Multiply at full precision and let the money formatter round only the final sum.
export function purchaseTotal(items) {
  let total = 0n
  for (const { unit_cost, received_qty } of items) {
    if (!decimal.test(unit_cost) || !decimal.test(received_qty) || Number(received_qty) === 0) return null
    total += scaled(unit_cost) * scaled(received_qty)
  }
  const digits = String(total).padStart(9, '0')
  return digits.slice(0, -8) + '.' + digits.slice(-8)
}
