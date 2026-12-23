// FastAPI can return UTC timestamps without a suffix when using SQLite.
export function timestamp(value) {
  if (!value) return null
  const time = Date.parse(/Z$|[+-]\d\d:\d\d$/.test(value) ? value : value + 'Z')
  return Number.isFinite(time) ? time : null
}

export function duration(ms) {
  if (ms == null) return '—'
  const minutes = Math.floor(Math.abs(ms) / 60000)
  if (!minutes && ms) return '<1 min'
  if (minutes < 60) return minutes + ' min'
  return Math.floor(minutes / 60) + ' h' + (minutes % 60 ? ' ' + minutes % 60 + ' min' : '')
}

export function timer(ms) {
  if (ms == null) return '—'
  const seconds = Math.max(0, Math.floor(ms / 1000))
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(n => String(n).padStart(2, '0')).join(':')
}

export function timing(step, now) {
  const start = timestamp(step.planned_start)
  const end = timestamp(step.planned_end)
  const actual = timestamp(step.started_at)
  const finish = timestamp(step.completed_at) ?? (step.status === 'in-process' ? now : null)
  return {
    planned: start != null && end != null ? end - start : null,
    elapsed: actual != null && finish != null ? finish - actual : null,
    startDelta: actual != null && start != null ? actual - start : null,
    remaining: finish != null && end != null ? end - finish : null,
  }
}

// Older batch responses have neither product_id nor a saved round size.
// Prefer an order line over a catalogue name and never pick between ambiguous matches.
export function batchProduct(batch, products, order) {
  if (!products) return null
  if (batch.product_id != null) return products.find(p => p.id === batch.product_id)
  if (batch.order_id && order) {
    const items = order.items.filter(i => i.product_name === batch.product_name && i.qty === batch.planned_qty)
    if (items.length === 1) return products.find(p => p.id === items[0].product_id)
  }
  const matches = products.filter(p => p.name === batch.product_name)
  return matches.length === 1 ? matches[0] : null
}

export function roundPlan(batch, product, steps) {
  const size = batch.standard_batch_size ?? product?.standard_batch_size
  if (!(size > 0)) return null
  const count = Math.ceil(batch.planned_qty / size)
  // Keep the saved batch schedule authoritative when a product has since changed.
  const matches = steps?.length === batch.steps.length && batch.steps.every((s, i) => {
    const source = steps[i]
    return s.sequence === source.sequence && s.step_name === source.step_name &&
      timing(s).planned === source.duration_minutes * count * 60000
  })
  if (!matches && !batch.standard_batch_size) return null
  return { count, size, last: batch.planned_qty - (count - 1) * size, steps: matches ? steps : null }
}

export function costEstimate(batch, plan, employees, machines) {
  if (!plan?.steps || !employees || !machines || !batch.steps.length) return null
  const rates = new Map(employees.map(e => [e.id, e.pay_rate]))
  const machineRates = new Map(machines.map(m => [m.id, m.operating_cost_per_hour]))
  let labour = 0
  let equipment = 0
  for (const [index, step] of batch.steps.entries()) {
    const source = plan.steps[index]
    const time = source.employee_minutes
    if ((time > 0 && !step.employees.length) || (source.machine_minutes > 0 && !step.machine)) return null
    for (const employee of step.employees) {
      const rate = rates.get(employee.id)
      if (rate == null) return null
      labour += Math.round(Number(rate) * 100) * time
    }
    if (step.machine) {
      const rate = machineRates.get(step.machine.id)
      if (rate == null) return null
      equipment += Math.round(Number(rate) * 100) * source.machine_minutes
    }
  }
  // Rates are in paise per hour. Round to paise once per cost category.
  const price = amount => Math.round(amount * plan.count / 60) / 100
  if (!Number.isSafeInteger((labour + equipment) * plan.count)) return null
  return { labour: price(labour), machine: price(equipment) }
}

export function shortfall(needed, stock) {
  if (needed == null || stock == null || needed === '') return null
  return Math.max(0, Math.round((Number(needed) - Number(stock)) * 10000) / 10000)
}
