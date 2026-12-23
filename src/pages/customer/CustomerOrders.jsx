import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import api from '../../api/api'
import { date, money, qty } from '../tenant/format'
import { Editor, Field, Load, Panel, Progress, Status, Table, Title } from '../tenant/ui'

function Order({ order, onCancel }) {
  const { order_status: status, items } = order
  const delivered = status === 'delivered'
  const canCancel = status === 'generated' || status === 'accepted'
  const reason = order.cancel_reason || order.order_reject_reason
  return <Panel title={'Order #' + order.id + ' · ' + order.business_name} actions={<Status value={status} />}>
    <div className="summary">
      <div><small>Ordered</small>{date(order.ordered_at)}</div>
      <div><small>Delivery deadline</small>{date(order.delivery_deadline)}</div>
      <div><small>Order total</small><b>{money(order.total_amount)}</b></div>
      {order.steps_total > 0 && <div><small>Production</small><Progress item={order} /></div>}
    </div>
    <Table rows={items} columns={['Product', 'Ordered', 'Delivered', 'Unit price', 'Amount']}
      cells={item => [
        item.product_name, qty(item.qty),
        delivered ? <span className={item.delivered_qty < item.qty ? 'negative' : ''}>
          {qty(item.delivered_qty)} of {qty(item.qty)}
        </span> : '—',
        money(item.unit_price), money(item.unit_price * (item.delivered_qty ?? item.qty)),
      ]} />
    {reason && <p className="notice">{status === 'rejected' ? 'Rejection' : 'Cancellation'} reason · {reason}</p>}
    {canCancel && <div className="pad"><button className="danger" onClick={onCancel}>Cancel order</button></div>}
  </Panel>
}

export default function CustomerOrders() {
  const [selected, setSelected] = useState(null)
  const { state } = useLocation()
  return <Load paths={['/customer/order']}>{([orders], reload, replace) => <>
    <Title title="My orders"><button onClick={reload}>Refresh</button></Title>
    {orders.some(o => o.id === state?.placed && o.order_status === 'generated') &&
      <p className="notice" role="status">Order #{state.placed} placed successfully.</p>}
    {!orders.length && <Panel><div className="empty">No orders yet. <Link to="/customer/products">Browse products</Link></div></Panel>}
    {orders.map(order => <Order key={order.id} order={order} onCancel={() => setSelected(order.id)} />)}
    {selected && <Editor title={'Cancel order #' + selected} submit="Confirm cancellation" danger
      onClose={() => setSelected(null)} onSave={async ({ reason }) => {
        const { data } = await api.post('/customer/order/' + selected + '/cancel', { reason })
        replace([orders.map(o => o.id === selected ? data : o)])
      }}>
      <Field label="Reason for cancellation" name="reason" maxLength={500} />
    </Editor>}
  </>}</Load>
}
