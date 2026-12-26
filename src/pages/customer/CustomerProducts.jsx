import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { Icon, Load, Panel, Table, Title } from '../tenant/ui'
import { money, qty } from '../tenant/format'

function AddToCart({ product }) {
  const { cart, saveCart } = useOutletContext()
  const item = cart.find(i => i.id === product.id)
  const otherFactory = cart.length > 0 && cart[0].business_id !== product.business_id
  const remaining = 1000000 - (item?.qty ?? 0)

  function add(event) {
    event.preventDefault()
    const count = Number(new FormData(event.currentTarget).get('qty'))
    if (item) {
      saveCart(cart.map(i => i.id === item.id ? { ...i, qty: i.qty + count } : i))
    } else {
      saveCart([...cart, { ...product, qty: count }])
    }
    event.currentTarget.reset()
  }

  if (otherFactory) return <small>Different factory</small>
  if (remaining < product.order_multiple || (!item && cart.length >= 100)) return <Link to="/customer/cart">Cart limit reached</Link>
  return <form className="actions" onSubmit={add}>
    <input className="cart-qty" aria-label={'Quantity for ' + product.name + ' in ' + product.unit} name="qty" type="number"
      min={product.order_multiple} step={product.order_multiple} max={remaining} defaultValue={product.order_multiple} required
      title={'Multiples of ' + qty(product.order_multiple) + ' ' + product.unit} />
    <span>{product.unit}</span>
    <button className="primary" type="submit">Add to cart</button>
    {item && <span role="status"><Link to="/customer/cart">{qty(item.qty)} {product.unit} in cart</Link></span>}
  </form>
}

function Catalogue({ products }) {
  const [term, setTerm] = useState('')
  const { cart } = useOutletContext()
  const factories = new Map()
  for (const product of products) {
    const { business_id, business_name, name } = product
    if (!(business_name + ' ' + name).toLowerCase().includes(term.trim().toLowerCase())) continue
    if (!factories.has(business_id)) factories.set(business_id, [])
    factories.get(business_id).push(product)
  }

  return <>
    <Panel>
      <div className="toolbar">
        <label className="search">
          <Icon d="M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 6 5 5" />
          <input type="search" aria-label="Search products or factories" placeholder="Search products or factories"
            value={term} onChange={e => setTerm(e.target.value)} />
        </label>
        <span className="count">{factories.size} {factories.size === 1 ? 'factory' : 'factories'}</span>
      </div>
      {cart.length > 0 && <p className="notice">Your cart contains items from <b>{cart[0].business_name}</b>.
        {' '}Place that order or remove those items before choosing another factory. <Link to="/customer/cart">Review cart</Link>
      </p>}
      {!factories.size && <div className="empty">{products.length
        ? 'No products match your search.' : 'No products are available to order yet.'}</div>}
    </Panel>
    {Array.from(factories, ([id, rows]) => <Panel key={id} title={rows[0].business_name}>
      <Table rows={rows} columns={['Product', 'Unit price', 'Shelf life', 'Quantity']}
        cells={p => [<span key="product"><b>{p.name}</b><br /><small>Multiples of {qty(p.order_multiple)} {p.unit}</small></span>,
          money(p.base_price) + ' / ' + p.unit,
          p.shelf_life_days && (p.shelf_life_days === 1 ? '1 day' : p.shelf_life_days + ' days'),
          <AddToCart key="add" product={p} />]} />
    </Panel>)}
  </>
}

export default function CustomerProducts() {
  const { cart } = useOutletContext()
  return <>
    <Title title="Products">
      <Link className="primary btn" to="/customer/cart">
        <Icon d="M2 4h3l3 12h11l3-9H6m3 13h1m7 0h1" />
        View cart ({qty(cart.reduce((sum, item) => sum + item.qty, 0))})
      </Link>
    </Title>
    <Load paths={['/customer/product']}>{([products]) => <Catalogue products={products} />}</Load>
  </>
}
