import { useState } from 'react'
import { qty, update } from './format'
import { Editor, Field, List, Load, Title } from './ui'

function balance(value) {
  return <b className={value < 0 ? 'negative' : ''}>{qty(value)}</b>
}

export default function ProductStock() {
  const [product, edit] = useState(null)
  return <Load paths={['product-stock']}>{([stock], reload) => <>
    <Title title="Finished product stock" />
    <List rows={stock} search={p => [p.name, p.sku]} empty="No finished products yet."
      columns={['Product', 'SKU', 'In stock', 'Promised', 'Free stock', 'Action']}
      cells={p => [<b key="name">{p.name}</b>, p.sku, balance(p.qty), qty(p.reserved_qty), balance(p.qty - p.reserved_qty),
        <button key="edit" onClick={() => edit(p)}>Correct stock</button>]} />
    {product && <Editor title={'Correct stock · ' + product.name} onClose={() => edit(null)}
      onSave={async values => { await update('product-stock/' + product.product_id, product, values); reload() }}>
      <p>Currently in stock <b>{qty(product.qty)}</b> · Promised <b>{qty(product.reserved_qty)}</b></p>
      <Field name="qty" type="number" label="Counted quantity" value={product.qty} max={100000000} />
    </Editor>}
  </>}</Load>
}
