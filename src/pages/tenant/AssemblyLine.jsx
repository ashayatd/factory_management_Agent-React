import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { date, qty } from './format'
import { timing } from './batch'
import { List, Load, Progress, Status, Title } from './ui'
import Planner from './Planner'

const statuses = ['planned', 'in-process', 'completed', 'cancelled']

// Steps overlap, so more than one step can be running.
function RunningStep({ batch, now }) {
  const steps = batch.steps.filter(s => s.status === 'in-process')
  if (!steps.length) return '—'
  return <div className="running-step">
    {steps.map(step => <div key={step.id}>
      <b>{step.step_name}</b> {timing(step, now).remaining < 0 && <span className="negative">Late</span>}
      <div>{step.employees.map(e => e.name).join(', ') || 'Unassigned'}</div>
      {step.started_at && <small>Started {date(step.started_at)}</small>}
    </div>)}
  </div>
}

export default function AssemblyLine() {
  const [params, setParams] = useSearchParams()
  const [adding, setAdding] = useState(params.has('product'))
  const navigate = useNavigate()
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const clock = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(clock)
  }, [])
  return <>
    <Title title="Assembly line">
      <button className="primary" onClick={() => setAdding(true)}>+ Make for stock</button>
    </Title>
    <Load paths={['batch']}>{([batches]) =>
      <List rows={batches} search={b => [b.batch_code, b.product_name, b.order_id]} statuses={statuses}
        columns={['Batch', 'Product', 'Quantity', 'Order', 'Status', 'Running step', 'Progress', 'Action']}
        empty="No batches yet. Accept an order or make a batch for stock."
        cells={b => [
          <Link key="code" to={'/tenant/batches/' + b.id}>{b.batch_code}</Link>, b.product_name, qty(b.planned_qty),
          b.order_id ? <Link to={'/tenant/orders/' + b.order_id}>#{b.order_id}</Link> : 'For stock',
          <Status key="status" value={b.status} />, <RunningStep key="running" batch={b} now={now} />,
          <Progress key="progress" item={b} />, <Link key="open" className="btn" to={'/tenant/batches/' + b.id}>Open</Link>,
        ]} />
    }</Load>
    {adding && <Planner defaults={{ product: params.get('product'), qty: params.get('qty') }}
      close={() => { setAdding(false); if (params.has('product')) setParams({}, { replace: true }) }}
      saved={batch => navigate('/tenant/batches/' + batch.id, { state: { order: params.get('order') } })} />}
  </>
}
