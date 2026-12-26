import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../../api/api'
import { date, localTime, money, qty } from './format'
import { Editor, Field, Lines, List, Load, Progress, Status, Title } from './ui'

const statuses = ['generated', 'accepted', 'in-process', 'ready', 'delivered', 'rejected', 'cancelled']

// Orders must be a multiple of the product's batch size. Re-mount the quantity when the product changes.
function OrderLine({ products }) {
  const [product, setProduct] = useState(null)
  const size = product?.standard_batch_size ?? 1
  return <div className="fields">
    <Field label="Product" name="product_id" onChange={e => setProduct(products.find(p => p.id === Number(e.target.value)) ?? null)}>
      <option value="">Select product</option>
      {products.map(p => <option key={p.id} value={p.id}>{p.name} · {p.sku} · {money(p.base_price)}</option>)}
    </Field>
    <Field key={size} label="Quantity" type="number" min={size} step={size} max={1000000} name="qty" value={size}
      hint={product && 'Multiples of ' + qty(size) + ' ' + product.unit} />
  </div>
}

function NewOrder({ products, close }) {
  const navigate = useNavigate()
  async function save({ customer_name, customer_mobile, delivery_deadline }, form) {
    const quantities = form.getAll('qty')
    const items = form.getAll('product_id').map((id, i) => ({ product_id: Number(id), qty: Number(quantities[i]) }))
    const { data } = await api.post('/tenant/order', {
      customer_name, customer_mobile, delivery_deadline: new Date(delivery_deadline).toISOString(), items,
    })
    navigate('/tenant/orders/' + data.id)
  }
  return <Editor title="New order" onSave={save} onClose={close} submit="Create order" disabled={!products.length} wide>
    <div className="fields">
      <Field label="Customer name" name="customer_name" maxLength={150} />
      <Field label="Mobile" name="customer_mobile" type="tel" maxLength={20} />
    </div>
    <Field label="Delivery deadline" name="delivery_deadline" type="datetime-local" min={localTime()} value={localTime(24)} />
    {products.length ? <Lines max={Math.min(products.length, 100)}>
      <OrderLine products={products} />
    </Lines> : <p className="notice">No active products. <Link to="/tenant/products">Manage products</Link></p>}
  </Editor>
}

export default function Orders() {
  const [adding, setAdding] = useState(false)
  return <>
    <Title title="Orders"><button className="primary" onClick={() => setAdding(true)}>+ New order</button></Title>
    <Load paths={['order']}>{([orders]) =>
      <List rows={[...orders].sort((a, b) => new Date(b.ordered_at) - new Date(a.ordered_at) || b.id - a.id)}
        search={o => ['#' + o.id, o.customer_name, o.customer_mobile, ...o.items.map(i => i.product_name)]}
        statuses={statuses} status={o => o.order_status}
        columns={['Order', 'Customer', 'Deadline', 'Amount', 'Status', 'Progress', 'Action']}
        empty="No orders yet. Create a new order for a phone or walk-in customer."
        cells={o => [
          <Link key="id" to={'/tenant/orders/' + o.id}>#{o.id}</Link>, o.customer_name, date(o.delivery_deadline), money(o.total_amount),
          <Status key="status" value={o.order_status} />, <Progress key="progress" item={o} />,
          <Link key="open" className="btn" to={'/tenant/orders/' + o.id}>Open</Link>,
        ]} />
    }</Load>
    {adding && <Load paths={['product']} close={() => setAdding(false)}>{([products]) =>
      <NewOrder products={products.filter(p => p.is_active)} close={() => setAdding(false)} />
    }</Load>}
  </>
}
