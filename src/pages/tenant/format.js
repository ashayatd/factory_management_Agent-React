import api from '../../api/api'
import { purchaseTotal } from './purchase'

const number = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 4 })
export const qty = value => number.format(value)
export const money = value => '₹' + qty(value)

export function purchaseAmount(items) {
  const total = purchaseTotal(items)
  return total === null ? '—' : money(total)
}

export const label = value => value === 'generated' ? 'New' : value.charAt(0).toUpperCase() + value.slice(1).replaceAll('-', ' ')

export function date(value) {
  if (!value) return '—'
  const day = value.length === 10
  const time = day ? {} : { hour: 'numeric', minute: '2-digit' }
  // UTC timestamps from SQLite may omit the timezone suffix.
  const timestamp = /Z$|[+-]\d\d:\d\d$/.test(value) ? value : value + 'Z'
  return new Date(day ? value + 'T00:00' : timestamp).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', ...time,
  })
}

export function localTime(hoursAhead = 0) {
  const now = new Date(Date.now() + hoursAhead * 3600000)
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function changes(original, values) {
  return Object.fromEntries(Object.entries(values).filter(([key, value]) => {
    const previous = original[key]
    if (typeof value === 'number' && previous != null) return Number(previous) !== value
    return JSON.stringify(value) !== JSON.stringify(previous)
  }))
}

export async function update(path, original, values) {
  const patch = changes(original, values)
  if (Object.keys(patch).length) await api.patch('/tenant/' + path, patch)
}
