import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import PortalLayout from '../PortalLayout'
import { Load } from '../tenant/ui'
import './customer.css'

const groups = [
  ['Shopping', [
    ['products', 'Products', 'M3 7l9-5 9 5v10l-9 5-9-5zm0 0 9 5 9-5m-9 5v10M8 5l9 5'],
    ['cart', 'Cart', 'M2 4h3l3 12h11l3-9H6m3 13h1m7 0h1'],
    ['orders', 'My orders', 'M9 5H5v16h14V5h-4M9 3h6v4H9zM9 12h6m-6 4h4'],
  ]],
  ['Account', [
    ['profile', 'My profile', 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1'],
  ]],
]

function CustomerSession({ customer, updateProfile }) {
  const key = 'customer_cart_' + customer.id
  const [cart, setCart] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(key))
      return Array.isArray(stored) ? stored : []
    } catch {
      return []
    }
  })

  function saveCart(items) {
    if (items.length) localStorage.setItem(key, JSON.stringify(items))
    else localStorage.removeItem(key)
    setCart(items)
  }

  return <Outlet context={{ customer, updateProfile, cart, saveCart }} />
}

export default function CustomerLayout() {
  return <PortalLayout portal="customer" groups={groups}>
    <Load paths={['/customer/profile']}>{([customer], _, replace) =>
      <CustomerSession key={customer.id} customer={customer} updateProfile={profile => replace([profile])} />
    }</Load>
  </PortalLayout>
}
