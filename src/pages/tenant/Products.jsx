import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/api'
import { money, qty, update } from './format'
import { Action, Editor, Field, List, Load, Status, Title } from './ui'

const status = product => product.is_active ? 'active' : 'inactive'

export default function Products() {
  const [product, edit] = useState(null)
  return <Load paths={['product']}>{([products], reload) => <>
    <Title title="Products"><button className="primary" onClick={() => edit({})}>+ Add product</button></Title>
    <List rows={products} search={p => [p.name, p.sku]} status={status} statuses={['active', 'inactive']}
      empty="No products yet. Add a product, then set up its manufacturing steps."
      columns={['Product', 'SKU', 'Batch size', 'Unit price', 'Shelf life', 'Status', 'Actions']}
      cells={p => [
        <Link key="product" to={'/tenant/products/' + p.id}>{p.name}</Link>, p.sku, qty(p.standard_batch_size) + ' ' + p.unit,
        money(p.base_price), p.shelf_life_days && p.shelf_life_days + ' days', <Status key="status" value={status(p)} />,
        <div key="actions" className="actions">
          <Link className="btn" to={'/tenant/products/' + p.id}>Steps & recipe</Link>
          <button onClick={() => edit(p)}>Edit</button>
          <Action run={async () => { await update('product/' + p.id, p, { is_active: !p.is_active }); reload() }}>
            {p.is_active ? 'Deactivate' : 'Activate'}
          </Action>
        </div>,
      ]} />
    {product && <Editor title={product.id ? 'Edit product' : 'Add product'} onClose={() => edit(null)}
      onSave={async values => {
        if (product.id) await update('product/' + product.id, product, values)
        else await api.post('/tenant/product', values)
        reload()
      }}>
      <Field label="Product name" name="name" value={product.name} maxLength={150} />
      {product.id && <Field label="SKU" name="sku" value={product.sku} maxLength={100} />}
      <div className="fields">
        <Field label="Standard batch size" name="standard_batch_size" type="number" value={product.standard_batch_size} min={1} max={1000000} />
        <Field label="Unit" name="unit" value={product.unit ?? 'pcs'} maxLength={20} hint="e.g. pcs, kg, m" />
        <Field label="Unit price (₹)" name="base_price" type="number" step="0.01" value={product.base_price} />
        <Field label="Shelf life in days (optional)" name="shelf_life_days" type="number" min={1} max={1000000} optional value={product.shelf_life_days} />
      </div>
    </Editor>}
  </>}</Load>
}
