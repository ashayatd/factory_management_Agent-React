import assert from 'node:assert/strict'
import test from 'node:test'
import { batchProduct, costEstimate, duration, roundPlan, shortfall, timer, timestamp, timing } from '../src/pages/tenant/batch.js'

const product = { id: 1, name: 'Bread', standard_batch_size: 40 }
const source = ['Mixing', 'Baking', 'Packing'].map((step_name, index) => ({
  step_name, sequence: index + 1, duration_minutes: [25, 40, 30][index],
  employee_minutes: [10, 15, 25][index], machine_minutes: [20, 40, 10][index],
}))
const times = ['11:46', '14:41', '19:21', '22:51'].map(t => '2026-12-22T' + t + ':00+05:30')
const batch = {
  product_name: 'Bread', planned_qty: 250, order_id: 3,
  steps: source.map(({ step_name, sequence }, i) => ({
    step_name, sequence, planned_start: times[i], planned_end: times[i + 1],
    employees: [{ id: i + 1 }], machine: { id: i + 1 },
  })),
}

test('the last 10 units get a full round without rounding the order up to 280', () => {
  const plan = roundPlan(batch, product, source)
  assert.equal(plan.count, 7)
  assert.equal(plan.last, 10)
  assert.deepEqual(batch.steps.map(s => duration(timing(s).planned)), ['2 h 55 min', '4 h 40 min', '3 h 30 min'])
  assert.equal(roundPlan({ ...batch, planned_qty: 280 }, product, source).last, 40)
})

test('the order can disambiguate products with the same name', () => {
  const products = [product, { ...product, id: 2 }]
  assert.equal(batchProduct(batch, products), null)
  const order = { items: [{ product_id: 1, product_name: 'Bread', qty: 250 }] }
  assert.equal(batchProduct(batch, products, order), product)
  assert.equal(roundPlan(batch, { ...product, standard_batch_size: 50 }, source), null)
  assert.equal(roundPlan(batch, product, source.slice(0, 2)), null)
})

test('start variance, live overtime and completed durations use the saved times', () => {
  const step = { ...batch.steps[0], status: 'in-process', started_at: '2026-12-22T06:21:00' }
  const end = timestamp(step.planned_end)
  const running = timing(step, end + 61000)
  assert.equal(duration(running.startDelta), '5 min')
  assert.equal(running.remaining, -61000)
  assert.equal(timer(running.elapsed), '02:51:01')
  const completed = { ...step, status: 'completed', completed_at: step.planned_end }
  assert.equal(timing(completed, end + 3600000).remaining, 0)
  assert.equal(timer(timing(completed, end + 3600000).elapsed), '02:50:00')
  assert.equal(timing(batch.steps[2], end + 86400000).remaining, null)
  assert.equal(timer(timing({}, 1234).elapsed), '—')
  assert.equal(timer(90000000), '25:00:00')
})

test('labour and machine estimates use configured minutes, team members and hourly rates', () => {
  const employees = [120, 100, 150].map((pay_rate, i) => ({ id: i + 1, pay_rate: String(pay_rate) }))
  const machines = [90, 120, 60].map((operating_cost_per_hour, i) => ({ id: i + 1, operating_cost_per_hour }))
  const plan = roundPlan(batch, product, source)
  assert.deepEqual(costEstimate(batch, plan, employees, machines), { labour: 752.5, machine: 840 })
  const extra = structuredClone(batch)
  extra.steps[0].employees.push({ id: 3 })
  assert.equal(costEstimate(extra, plan, employees, machines).labour, 927.5)
  assert.equal(costEstimate(batch, plan, [], machines), null)
  assert.equal(costEstimate(batch, null, employees, machines), null)
})

test('shortage uses four decimal places, handles negative stock and excludes completed rows', () => {
  assert.equal(shortfall('71.4000', '50.0000'), 21.4)
  assert.equal(shortfall('50', '49.9999'), 0.0001)
  assert.equal(shortfall(10, -2), 12)
  assert.equal(shortfall(5, '100'), 0)
  assert.equal(shortfall(5, undefined), null)
  assert.equal(shortfall(null, '0'), null)
})
