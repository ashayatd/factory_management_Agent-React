import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import api, { getErrorMessage } from '../../api/api'
import { changes, date, money, purchaseAmount, qty } from './format'
import { purchaseFields } from './purchase'
import PurchaseItemFields from './PurchaseItemFields'
import { Action, Editor, Field, Load, Panel, Status, Table, Title } from './ui'

function editError(error) {
  const { status, data } = error.response ?? {}
  if (status === 405 || status === 501 || (status === 404 && data?.detail === 'Not Found')) {
    return 'This server does not support editing purchase items yet. Your changes have not been saved.'
  }
  return getErrorMessage(error)
}

function EditItem({ item, items, close, reload }) {
  const stocked = item.raw_material_id != null
  const original = purchaseFields(item)
  const [draft, setDraft] = useState(original)
  const patch = changes(original, purchaseFields(draft))
  const total = purchaseAmount(items.map(i => i.id === item.id ? draft : i))

  async function save() {
    try {
      await api.patch('/tenant/purchase/item/' + item.id + (stocked ? '/stocked' : ''), patch)
      reload()
    } catch (error) {
      if (error.response?.status === 409) reload()
      throw error
    }
  }

  return <Editor title={stocked ? 'Edit stocked item' : 'Edit purchase item'} submit="Save changes"
    onClose={close} onSave={save} disabled={!Object.keys(patch).length} getSaveError={editError}
    summary={'Purchase total ' + total}>
    {stocked && <>
      <div>
        <b>{item.item_name}</b>
        <div>Recorded · {qty(item.received_qty)} {item.base_unit} × {money(item.unit_cost)} = {purchaseAmount([item])}</div>
      </div>
      <p className="notice">This lot stays in stock. Changing the quantity also updates the amount on hand.</p>
    </>}
    <PurchaseItemFields item={draft} onChange={setDraft} stocked={stocked} />
  </Editor>
}

function AddMaterial({ itemId, items, materials, close, reload }) {
  const [selected, select] = useState('new')
  const [editing, setEditing] = useState(false)
  const item = items.find(i => i.id === itemId)
  if (!item || item.raw_material_id) return null
  if (editing) return <EditItem item={item} items={items} close={() => setEditing(false)} reload={reload} />

  const material = materials.find(m => String(m.id) === selected)
  const canAdd = selected === 'new' || material?.base_unit === item.base_unit
  async function save({ name, minimum_stock_qty }) {
    if (!canAdd) return false
    const payload = selected === 'new' ? { new_material: { name, minimum_stock_qty } } : { raw_material_id: Number(selected) }
    await api.post('/tenant/purchase/item/' + item.id + '/raw-material', payload)
    reload()
  }
  return <Editor title="Add to raw material" submit="Add to stock" onClose={close} onSave={save} disabled={!canAdd}>
    <b>{item.item_name} · {qty(item.received_qty)} {item.base_unit}</b>
    <Field label="Raw material" onChange={e => select(e.target.value)} value={selected}>
      <option value="new">Create a new material</option>
      {materials.map(m => <option key={m.id} value={m.id}>{m.name} ({m.base_unit})</option>)}
    </Field>
    {material && !canAdd && <div className="notice warning stack" role="status">
      <p>{material.name} is stocked in {material.base_unit}. This purchase uses {item.base_unit}.
        Update the purchase unit, quantity and cost per unit to continue.</p>
      <div><button type="button" onClick={() => setEditing(true)}>Edit purchase item</button></div>
    </div>}
    {selected === 'new' && <>
      <Field label="Material name" name="name" maxLength={150} value={item.item_name} />
      <Field label="Minimum stock" name="minimum_stock_qty" type="number" step="0.0001" value={0} />
    </>}
  </Editor>
}

function Receipts({ purchase, reload }) {
  const [upload, setUpload] = useState(false)
  const [preview, setPreview] = useState(null)
  const path = '/tenant/purchase/' + purchase.id + '/media'
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url) }, [preview])

  async function open(id) {
    const { data } = await api.get(path + '/' + id, { responseType: 'blob' })
    setPreview({ url: URL.createObjectURL(data), type: data.type })
  }

  return <Panel title="Receipts" actions={<button onClick={() => setUpload(true)}>Upload receipt</button>}>
    <div className="stack pad">
      {!purchase.media.length && <small>No receipts uploaded.</small>}
      {purchase.media.map(m => <div key={m.id} className="row">
        <span>{m.mime_type.split('/')[1].toUpperCase()} · {date(m.created_at)}</span>
        <Action run={() => open(m.id)}>Open receipt</Action>
      </div>)}
    </div>
    {upload && <Editor title="Upload receipt" submit="Upload" onClose={() => setUpload(false)}
      onSave={async (_, form) => {
        form.set('media_type', 'receipt_scan')
        await api.post(path, form)
        reload()
      }}>
      <Field label="JPG, PNG or PDF up to 10 MB" name="file" type="file" accept="image/jpeg,image/png,application/pdf"
        onChange={e => {
          const input = e.target
          input.setCustomValidity(input.files[0]?.size > 10 * 1024 * 1024 ? 'Choose a file up to 10 MB.' : '')
        }} />
    </Editor>}
    {preview && <Editor title="Receipt" wide onClose={() => setPreview(null)}>
      {preview.type === 'application/pdf'
        ? <iframe className="receipt" title="Receipt PDF" src={preview.url} />
        : <img className="receipt" alt="Purchase receipt" src={preview.url} />}
      <a href={preview.url} target="_blank" rel="noreferrer">Open in new tab</a>
    </Editor>}
  </Panel>
}

export default function PurchaseDetail() {
  const { purchaseId } = useParams()
  const [addingId, setAddingId] = useState(null)
  const [editing, setEditing] = useState(null)
  return <Load paths={['purchase/' + purchaseId, 'raw-material']}>{([purchase, materials], reload) => <>
    <Title title={'Purchase #' + purchase.id} back={['purchases', 'Purchases']} />
    <Panel>
      <div className="summary">
        <div><small>Vendor</small><b>{purchase.vendor_name}</b></div>
        <div><small>Mobile</small>{purchase.vendor_mobile || '—'}</div>
        <div><small>Received</small>{date(purchase.received_at)}</div>
        {purchase.notes && <div><small>Notes</small>{purchase.notes}</div>}
      </div>
    </Panel>
    {purchase.editable_stock_item_ids
      ? <p className="notice">You can edit a stocked item while its full quantity remains and no production step has used it.</p>
      : <p className="notice warning">This server only supports editing pending items. Update the server to edit unused stock.</p>}
    <Panel title="Purchased items">
      <Table rows={purchase.items} columns={['Item', 'Quantity', 'Unit cost', 'Amount', 'Expiry', 'Actions']}
        cells={i => [i.item_name, qty(i.received_qty) + ' ' + i.base_unit, money(i.unit_cost), purchaseAmount([i]),
          date(i.expiry_date), i.raw_material_id
            ? <div className="actions">
              <Status value="stocked" />
              {purchase.editable_stock_item_ids?.includes(i.id) &&
                <button onClick={() => setEditing(i)}>Edit</button>}
            </div>
            : <div className="actions">
              <button onClick={() => setEditing(i)}>Edit</button>
              <button onClick={() => setAddingId(i.id)}>Add to raw material</button>
            </div>]} />
      <div className="total">Total {purchaseAmount(purchase.items)}</div>
    </Panel>
    <Receipts purchase={purchase} reload={reload} />
    {editing && <EditItem item={editing} items={purchase.items} close={() => setEditing(null)} reload={reload} />}
    {addingId && <AddMaterial itemId={addingId} items={purchase.items} materials={materials}
      close={() => setAddingId(null)} reload={reload} />}
  </>}</Load>
}
