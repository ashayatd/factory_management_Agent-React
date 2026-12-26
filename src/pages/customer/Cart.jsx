import { useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import api, { getErrorMessage } from '../../api/api'
import { localTime, money, qty } from '../tenant/format'
import { Field, Load, Panel, Table, Title } from '../tenant/ui'

function Checkout({ products }) {
  const { cart, saveCart } = useOutletContext()
  const navigate = useNavigate()
  const [deadline] = useState(() => localTime(24))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const current = new Map(products.map(p => [p.id, p]))
  const unavailable = cart.some(item => current.get(item.id)?.business_id !== cart[0].business_id)
  const total = cart.reduce((sum, item) => sum + Number(current.get(item.id)?.base_price ?? 0) * item.qty, 0)

  async function placeOrder(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    if (busy || unavailable) return
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post('/customer/order', {
        delivery_deadline: new Date(form.get('delivery_deadline')).toISOString(),
        items: cart.map(item => ({ product_id: item.id, qty: item.qty })),
      })
      saveCart([])
      navigate('/customer/orders', { state: { placed: data.id }, replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
      setBusy(false)
    }
  }

  return <form onSubmit={placeOrder}>
    <fieldset className="checkout" disabled={busy}>
      {unavailable && <p className="notice warning">Remove unavailable items before placing the order.</p>}
      <Panel title={current.get(cart[0].id)?.business_name ?? cart[0].business_name}>
        <Table columns={['Product', 'Unit price', 'Quantity', 'Amount', 'Action']} rows={cart}
          cells={item => {
            const product = current.get(item.id)
            // Older cart entries were saved before order_multiple and unit existed.
            const multiple = product?.order_multiple ?? 1
            const unit = product?.unit ?? item.unit ?? ''
            return [
              <b key="name">{product?.name ?? item.name}</b>,
              product ? money(product.base_price) : 'Unavailable',
              <span key="qty" className="actions">
                <input type="number" className="cart-qty" aria-label={'Quantity for ' + item.name + ' in ' + unit}
                  min={multiple} step={multiple} max={1000000} required defaultValue={item.qty}
                  title={'Multiples of ' + qty(multiple) + ' ' + unit} onChange={event => {
                    if (!event.target.validity.valid) return
                    saveCart(cart.map(i => i.id === item.id ? { ...i, qty: event.target.valueAsNumber } : i))
                  }} />
                {unit}
              </span>,
              product ? money(product.base_price * item.qty) : '—',
              <button key="remove" className="danger" type="button"
                onClick={() => saveCart(cart.filter(i => i.id !== item.id))}>Remove</button>,
            ]
          }} />
        <div className="total">Order total {money(total)}</div>
      </Panel>
      <Panel title="Delivery">
        <div className="pad stack">
          <div className="row checkout-row">
            <Field label="Delivery deadline" name="delivery_deadline" type="datetime-local" min={localTime()} value={deadline} />
            <button className="primary" type="submit" disabled={unavailable || busy}>{busy ? 'Placing order…' : 'Place order'}</button>
          </div>
          {error && <p role="alert" className="notice fail">{error}</p>}
        </div>
      </Panel>
    </fieldset>
  </form>
}

export default function Cart() {
  const { cart } = useOutletContext()
  return <>
    <Title title="Cart"><Link className="btn" to="/customer/products">Browse products</Link></Title>
    {cart.length ? <Load paths={['/customer/product']}>{([products]) =>
      <Checkout products={products} />
    }</Load> : <Panel><div className="empty">Your cart is empty. <Link to="/customer/products">Add products</Link></div></Panel>}
  </>
}
