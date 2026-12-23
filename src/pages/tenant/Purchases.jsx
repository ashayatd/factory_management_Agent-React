import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../../api/api'
import { date, purchaseAmount, qty } from './format'
import { purchaseFields } from './purchase'
import PurchaseItemFields from './PurchaseItemFields'
import { Editor, Field, Lines, List, Load, Title } from './ui'

function NewPurchase({ close }) {
  const navigate = useNavigate()
  const [rows, setRows] = useState([{ key: 0 }])
  async function save({ vendor_name, vendor_mobile, notes }) {
    const items = rows.map(purchaseFields)
    const { data } = await api.post('/tenant/purchase', { vendor_name, vendor_mobile, notes, items })
    navigate('/tenant/purchases/' + data.id)
  }
  return <Editor title="New purchase" submit="Save purchase" wide onClose={close} onSave={save}
    summary={'Total ' + purchaseAmount(rows)}>
    <div className="fields">
      <Field label="Vendor name" name="vendor_name" maxLength={150} />
      <Field label="Mobile (optional)" name="vendor_mobile" optional type="tel" maxLength={20} />
    </div>
    <Field label="Notes (optional)" name="notes" optional />
    <Lines items={rows} onItemsChange={setRows}>{row =>
      <PurchaseItemFields item={row} onChange={next => setRows(rows.map(r => r === row ? next : r))} />
    }</Lines>
    <small>After saving, add each item to raw materials to include it in stock.</small>
  </Editor>
}

export default function Purchases() {
  const [adding, setAdding] = useState(false)
  const [offset, setOffset] = useState(0)
  return <>
    <Title title="Purchases"><button className="primary" onClick={() => setAdding(true)}>+ New purchase</button></Title>
    <Load paths={['purchase?limit=51&offset=' + offset]}>{([rows]) => <>
      <List rows={rows.slice(0, 50)} search={p => [p.vendor_name, p.id, ...p.items.map(item => item.item_name)]}
        columns={['Purchase', 'Vendor', 'Received', 'Items', 'Total', 'Stocked']} empty="No purchases recorded yet."
        cells={p => [
          <Link key="purchase" to={'/tenant/purchases/' + p.id}>#{p.id}</Link>, p.vendor_name, date(p.received_at),
          p.items.map(i => i.item_name + ' · ' + qty(i.received_qty) + ' ' + i.base_unit).join(', '),
          purchaseAmount(p.items),
          p.items.filter(i => i.raw_material_id).length + ' of ' + p.items.length,
        ]} />
      {(offset > 0 || rows.length > 50) && <div className="actions">
        <button disabled={!offset} onClick={() => setOffset(offset - 50)}>Previous</button>
        Page {1 + offset / 50}
        <button disabled={rows.length <= 50} onClick={() => setOffset(offset + 50)}>Next</button>
      </div>}
    </>}</Load>
    {adding && <NewPurchase close={() => setAdding(false)} />}
  </>
}
