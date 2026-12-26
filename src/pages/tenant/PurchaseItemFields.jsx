import { purchaseAmount } from './format'
import { decimalError } from './purchase'
import { Field } from './ui'

export default function PurchaseItemFields({ item, onChange, stocked = false }) {
  function change(event) {
    const input = event.target
    if (input.inputMode === 'decimal') {
      input.setCustomValidity(decimalError(input.value, input.name === 'received_qty'))
    }
    onChange({ ...item, [input.name]: input.value || null })
  }

  return <div className="fields" onChange={change}>
    {!stocked && <>
      <Field label="Item name" name="item_name" value={item.item_name} maxLength={150} />
      <Field label="Unit" name="base_unit" value={item.base_unit ?? 'kg'}>
        {['kg', 'g', 'l', 'ml', 'm', 'pcs'].map(u => <option key={u}>{u}</option>)}
      </Field>
    </>}
    <Field label={item.base_unit === 'pcs' ? 'Cost per piece (₹)' : 'Cost per unit (₹)'}
      name="unit_cost" inputMode="decimal" value={item.unit_cost} />
    <Field label={stocked ? 'Quantity (' + item.base_unit + ')' : 'Quantity'}
      name="received_qty" inputMode="decimal" value={item.received_qty} />
    <Field label="Expiry date (optional)" name="expiry_date" type="date" optional value={item.expiry_date} />
    <div className="item-amount" aria-live="polite"><small>Amount</small><strong>{purchaseAmount([item])}</strong></div>
  </div>
}
