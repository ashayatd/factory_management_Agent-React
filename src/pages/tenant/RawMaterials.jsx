import { useState } from 'react'
import { Link } from 'react-router-dom'
import { date, money, qty, update } from './format'
import { Editor, Field, List, Load, Status, Table, Title } from './ui'

function Lots({ material, close, reload }) {
  const [lot, edit] = useState(null)
  return <Editor title={material.name + ' · Lots'} wide onClose={close}
    submit="Save count" onSave={lot && (async values => {
      await update('inventory/lot/' + lot.id, lot, values)
      reload()
    })}>
    <Load paths={['inventory/' + material.id + '/lots']}>{([lots]) =>
      <Table rows={lots} columns={['Lot', 'Item', 'Expiry', 'Unit cost', 'Received', 'Remaining', 'Action']}
        empty="This material has no lots."
        cells={l => ['#' + l.id, l.item_name, date(l.expiry_date), money(l.unit_cost), qty(l.received_qty),
          <span key="qty" className={l.remaining_qty < 0 ? 'negative' : ''}>{qty(l.remaining_qty)} {l.base_unit}</span>,
          <button key="edit" type="button" onClick={() => edit(l)}>Correct</button>]} />
    }</Load>
    {lot && <Field key={lot.id} label={'Lot #' + lot.id + ' · Counted quantity (' + material.base_unit + ')'}
      type="number" name="remaining_qty" step="0.0001" value={lot.remaining_qty} />}
  </Editor>
}

export default function RawMaterials() {
  const [material, edit] = useState(null)
  const [selected, view] = useState(null)
  const [lowOnly, setLowOnly] = useState(false)
  return <Load paths={['inventory', 'inventory/low-stock']}>{([stock, low], reload) => <>
    <Title title="Raw materials"><Link className="btn" to="/tenant/purchases">View purchases</Link></Title>
    <List rows={lowOnly ? low : stock} search={m => m.name}
      columns={['Material', 'Unit', 'Total stock', 'Minimum', 'Status', 'Actions']}
      empty={lowOnly ? 'No materials are low.' : 'Add items from a purchase to start tracking stock.'}
      cells={m => [<b key="name">{m.name}</b>, m.base_unit,
        <b key="stock" className={m.total_stock < 0 ? 'negative' : ''}>{qty(m.total_stock)}</b>, qty(m.minimum_stock_qty),
        low.some(l => l.id === m.id) ? <Status value="low stock" /> : <Status value="stocked" />,
        <div key="actions" className="actions"><button onClick={() => view(m)}>View lots</button><button onClick={() => edit(m)}>Edit</button></div>]}>
      <label><input type="checkbox" checked={lowOnly} onChange={e => setLowOnly(e.target.checked)} /> Low stock only ({low.length})</label>
    </List>
    {selected && <Lots material={selected} close={() => view(null)} reload={reload} />}
    {material && <Editor title="Edit raw material" onClose={() => edit(null)}
      onSave={async values => { await update('raw-material/' + material.id, material, values); reload() }}>
      <Field label="Material name" name="name" value={material.name} maxLength={150} />
      <Field label={'Minimum stock (' + material.base_unit + ')'} name="minimum_stock_qty"
        type="number" step="0.0001" value={material.minimum_stock_qty} />
    </Editor>}
  </>}</Load>
}
