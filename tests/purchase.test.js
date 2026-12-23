import assert from 'node:assert/strict'
import test from 'node:test'
import { decimalError, purchaseFields, purchaseTotal } from '../src/pages/tenant/purchase.js'

test('the two quantity corrections account for the entire purchase difference', () => {
  const maida = { unit_cost: '42.0000', received_qty: '50.0000' }
  const sugar = { unit_cost: '44.0000', received_qty: '49.9999' }
  const items = [
    maida, sugar,
    { unit_cost: 520, received_qty: 20 },
    { unit_cost: 7, received_qty: 300 },
    { unit_cost: '0.6', received_qty: '1000' },
  ]
  assert.equal(purchaseTotal([sugar]), '2199.99560000')
  assert.equal(purchaseTotal(items), '17399.99560000')
  sugar.received_qty = '50'
  assert.equal(purchaseTotal(items), '17400.00000000')
  maida.received_qty = '100'
  assert.equal(purchaseTotal(items), '19500.00000000')
})

test('products keep all eight decimal places until the final display', () => {
  const small = { unit_cost: '.0001', received_qty: '0.0001' }
  const large = { unit_cost: '9999999999.9999', received_qty: '9999999999.9999' }
  assert.equal(purchaseTotal([small, small]), '0.00000002')
  assert.equal(purchaseTotal([large, small]), '99999999999998000000.00000002')
})

test('drafts without valid costs or quantities have no total', () => {
  assert.equal(purchaseTotal([{}]), null)
  for (const invalid of ['-1', '1e3', '0.00001', '10000000000', 'abc', '.']) {
    assert.ok(decimalError(invalid, false))
    assert.equal(purchaseTotal([{ unit_cost: invalid, received_qty: '1' }]), null)
  }
  assert.ok(decimalError('0.0000', true))
  assert.equal(decimalError('0', false), '')
  assert.equal(decimalError('.0001', true), '')
  assert.equal(purchaseTotal([{ unit_cost: '0', received_qty: '0.0001' }]), '0.00000000')
  assert.equal(purchaseTotal([{ unit_cost: '1', received_qty: '0' }]), null)
})

test('editable fields exclude IDs, UI keys and stock balances', () => {
  const item = { key: 3, id: 12, item_name: 'Sugar', unit_cost: 44, received_qty: '50', remaining_qty: 49 }
  assert.deepEqual(purchaseFields(item), {
    item_name: 'Sugar', base_unit: 'kg', unit_cost: '44', received_qty: '50', expiry_date: null,
  })
})

test('decimal shorthand is sent in the format required by the purchase API', () => {
  const draft = { unit_cost: '.6000', received_qty: '50.' }
  const fields = purchaseFields(draft)
  assert.equal(fields.unit_cost, '0.6000')
  assert.equal(fields.received_qty, '50')
  assert.equal(purchaseTotal([draft]), purchaseTotal([fields]))
  assert.equal(purchaseFields({ unit_cost: '9999999999.9999' }).unit_cost, '9999999999.9999')
})
