import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../../api/api'
import { date, money, qty } from './format'
import { Editor, Field, Load, Panel, Progress, Status, Table, Title } from './ui'
import Planner from './Planner'

function Delivery({ order, stock, close, saved }) {
  const lines = order.items.map(item => ({
    ...item, available: stock.find(p => p.product_id === item.product_id)?.qty ?? 0,
  }))
  async function deliver(values) {
    const items = lines.filter(i => values['qty' + i.id] !== i.qty)
      .map(i => ({ order_item_id: i.id, qty: values['qty' + i.id] }))
    const { data } = await api.post('/tenant/order/' + order.id + '/deliver', items.length ? { items } : {})
    saved(data)
  }
  return <Editor title={'Deliver order #' + order.id} onClose={close} onSave={deliver} submit="Confirm delivery">
    {lines.map(i => <div className="stack line-item" key={i.id}>
      <b>{i.product_name}</b>
      <div className="row">
        <span>Ordered · {qty(i.qty)}</span>
        <span className={i.available < i.qty ? 'negative' : ''}>In stock · {qty(i.available)}</span>
      </div>
      {i.available < i.qty && <div className="notice warning">
        {qty(i.qty - i.available)} short. Deliver fewer units or
        <Link to={'/tenant/batches?product=' + i.product_id + '&qty=' + (i.qty - i.available) + '&order=' + order.id}>
          make {qty(i.qty - i.available)} more
        </Link>
      </div>}
      <Field name={'qty' + i.id} label="Quantity to deliver" type="number" max={i.qty} value={Math.max(0, Math.min(i.qty, i.available))} />
    </div>)}
    <small>Confirming closes this order, including when you deliver fewer units.</small>
  </Editor>
}

function OrderBatches({ order }) {
  return <Load paths={['batch']}>{([batches]) => <Panel title="Production batches">
    <Table rows={batches.filter(b => b.order_id === order.id)} columns={['Batch', 'Product', 'Quantity', 'Status', 'Progress']}
      empty="This order is supplied from stock."
      cells={b => [<Link key="code" to={'/tenant/batches/' + b.id}>{b.batch_code}</Link>, b.product_name, qty(b.planned_qty),
        <Status key="status" value={b.status} />, <Progress key="progress" item={b} />]} />
  </Panel>}</Load>
}

function Order({ order, saved }) {
  const [action, setAction] = useState(null)
  const close = () => setAction(null)
  const status = order.order_status
  const isNew = status === 'generated'
  const delivered = status === 'delivered'
  const reason = order.order_reject_reason || order.cancel_reason
  async function decline(values) {
    const { data } = await api.post('/tenant/order/' + order.id + '/' + action, values)
    saved(data)
  }
  return <>
    <Title title={'Order #' + order.id} back={['orders', 'Orders']}>
      {isNew && <button className="primary" onClick={() => setAction('plan')}>Plan & accept</button>}
      {isNew && <button className="danger" onClick={() => setAction('reject')}>Reject</button>}
      {(isNew || status === 'accepted') && <button className="danger" onClick={() => setAction('cancel')}>Cancel order</button>}
      {status === 'ready' && <button className="primary" onClick={() => setAction('deliver')}>Deliver</button>}
    </Title>
    <Panel>
      <div className="summary">
        <div><small>Customer</small><b>{order.customer_name}</b></div>
        <div><small>Mobile</small>{order.customer_mobile || '—'}</div>
        <div><small>Ordered</small>{date(order.ordered_at)}</div>
        <div><small>Delivery deadline</small>{date(order.delivery_deadline)}</div>
        <div><small>Status</small><Status value={status} /></div>
        {!!order.steps_total && <div><small>Progress</small><Progress item={order} /></div>}
      </div>
      {reason && <p className="notice">{status === 'rejected' ? 'Rejection' : 'Cancellation'} reason · {reason}</p>}
    </Panel>
    <Panel title="Order items">
      <Table rows={order.items} columns={['Product', 'Ordered', 'Delivered', 'Unit price', 'Amount']}
        cells={i => [i.product_name, qty(i.qty), delivered ? qty(i.delivered_qty) : '—', money(i.unit_price),
          money((i.delivered_qty ?? i.qty) * i.unit_price)]} />
      <div className="total">Order total {money(order.total_amount)}</div>
    </Panel>
    {order.steps_total > 0 && <OrderBatches key={status} order={order} />}
    {action === 'plan' && <Planner order={order} close={close} saved={result => { close(); saved(result) }} />}
    {action === 'deliver' && <Load paths={['product-stock']} close={close}>{([stock]) =>
      <Delivery {...{ order, stock, close, saved }} />
    }</Load>}
    {(action === 'reject' || action === 'cancel') && <Editor title={action === 'reject' ? 'Reject order' : 'Cancel order'}
      submit={action === 'reject' ? 'Confirm rejection' : 'Confirm cancellation'} danger onClose={close} onSave={decline}>
      <Field label="Reason" name="reason" maxLength={500} />
    </Editor>}
  </>
}

export default function OrderDetail() {
  const { orderId } = useParams()
  return <Load paths={['order']}>{([orders], _, replace) => {
    const order = orders.find(o => o.id === Number(orderId))
    if (!order) return <p className="notice fail">Order not found. <Link to="/tenant/orders">Back to orders</Link></p>
    return <Order order={order} saved={result => replace([[result]])} />
  }}</Load>
}
