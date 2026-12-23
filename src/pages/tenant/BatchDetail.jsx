import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import api from '../../api/api'
import { changes, date, money, qty } from './format'
import { duration, shortfall, timer, timestamp, timing } from './batch'
import { useBatchData, useInventory } from './useBatchData'
import { Action, Editor, Field, Icon, Load, MachinePicker, Panel, Status, Table, Team, Title, Warnings } from './ui'
import Stepper from './Stepper'
import './batchDetail.css'

function Stock({ material, inventory, needed }) {
  const stock = inventory?.get(material.raw_material_id)
  if (inventory === undefined) return 'Checking…'
  if (stock == null) return 'Unavailable'
  const short = shortfall(needed, stock)
  return <span className={short > 0 || stock < 0 ? 'negative' : ''}>
    {qty(stock)} {material.base_unit}
    {short > 0 && <strong className="shortage">Short by {qty(short)} {material.base_unit}</strong>}
  </span>
}

function MaterialInput({ material, inventory }) {
  const [amount, setAmount] = useState(material.planned_qty)
  return <div className="batch-usage">
    <Field label={material.name + ' used (' + material.base_unit + ')'} name={'used' + material.raw_material_id}
      type="number" step="0.0001" value={material.planned_qty} onChange={e => setAmount(e.target.value)} />
    <div aria-live="polite"><small>In stock</small><Stock material={material} inventory={inventory} needed={amount} /></div>
  </div>
}

function CompleteStep({ batch, step, close, saved, employees, machines, inventory }) {
  const next = batch.steps[batch.steps.indexOf(step) + 1]
  const last = !next
  const team = step.employees.map(e => e.id)
  async function complete(values, form) {
    const body = changes({ employee_ids: team, machine_id: step.machine?.id ?? null }, {
      employee_ids: form.getAll('employee_ids').map(Number), machine_id: Number(values.machine_id) || null,
    })
    const materials = step.materials.filter(m => values['used' + m.raw_material_id] !== Number(m.planned_qty))
      .map(m => ({ raw_material_id: m.raw_material_id, used_qty: values['used' + m.raw_material_id] }))
    if (materials.length) body.materials = materials
    if (last) {
      body.good_qty = values.good_qty
      body.scrap_qty = values.scrap_qty
    }
    const { data } = await api.post('/tenant/batch/step/' + step.id + '/complete', body)
    saved(data)
  }

  return <Editor title={'Complete · ' + step.step_name} submit="Complete step" onSave={complete} onClose={close}>
    <Team title="Who worked" employees={employees} ids={team} />
    <MachinePicker machines={machines} value={step.machine?.id} />
    {!!step.materials.length && <p className="notice">Completing this step deducts the quantities below from raw materials.</p>}
    {step.materials.map(m => <MaterialInput key={m.raw_material_id} material={m} inventory={inventory} />)}
    {next && <p className="notice">Completing this step starts <b>{next.step_name}</b> immediately.</p>}
    {last && <>
      <h3>Final output · {qty(batch.planned_qty)} planned</h3>
      <div className="fields">
        <Field type="number" name="good_qty" label="Good quantity" max={1000000} value={batch.planned_qty} />
        <Field type="number" name="scrap_qty" label="Scrap quantity" max={1000000} value={0} />
      </div>
    </>}
  </Editor>
}

function Deadline({ order, batch, now }) {
  const deadline = timestamp(order.delivery_deadline)
  const end = timestamp(batch.steps.at(-1)?.planned_end)
  const open = ['planned', 'in-process'].includes(batch.status)
  const overdue = open && deadline != null && now > deadline
  const atRisk = open && deadline != null && end != null && end > deadline
  return <div>
    <small>Delivery deadline</small>
    <b>{date(order.delivery_deadline)}</b>
    {overdue ? <span className="negative">Deadline passed</span> :
      atRisk ? <span className="negative">Planned finish after deadline</span> :
        open && deadline != null && <small>Due in {duration(deadline - now)}</small>}
  </div>
}

function BatchSummary({ batch, info, orderId, now }) {
  const { plan, order, costs } = info
  const unknown = info.batch ? 'Unavailable' : 'Loading…'
  return <Panel>
    <div className="summary batch-summary">
      <div><small>Planned quantity</small><b>{qty(batch.planned_qty)} units</b></div>
      <div><small>Rounds (estimated)</small>
        <b>{plan ? qty(plan.count) + (plan.count === 1 ? ' round' : ' rounds') + ' of up to ' + qty(plan.size) : unknown}</b>
        {plan && plan.last !== plan.size && <small>Last round · {qty(plan.last)} {plan.last === 1 ? 'unit' : 'units'}</small>}
      </div>
      {orderId && <>
        <div><small>Customer</small><b>{order?.customer_name || unknown}</b>
          <Link to={'/tenant/orders/' + orderId}>Order #{orderId}</Link></div>
        {order && <Deadline {...{ order, batch, now }} />}
      </>}
      {batch.status === 'completed' && <div><small>Output</small>
        <b>{qty(batch.actual_good_qty)} good · {qty(batch.scrap_qty)} scrap</b></div>}
      {batch.status !== 'cancelled' && <div>
        <small>Est. labour + machine</small>
        <b>{costs ? money(costs.labour + costs.machine) : unknown}</b>
        {costs && <small>Labour {money(costs.labour)} · Machine {money(costs.machine)}</small>}
      </div>}
    </div>
    {info.batch && batch.status !== 'cancelled' && <details className="batch-basis">
      <summary>How rounds and costs are estimated</summary>
      <p>{plan ? 'The number of rounds uses the current standard batch size. A partial last round takes the full scheduled time.' :
        'The current product and its step times could not be matched reliably to this saved batch.'}</p>
      <p>{costs ? 'Each assigned worker and machine uses its configured minutes per round at current hourly rates. This estimate excludes materials and may differ from actual cost.' :
        'A cost estimate requires matching step times, assignments and hourly rates. Actual costs are unavailable.'}</p>
    </details>}
  </Panel>
}

function StepStatus({ step, batch, now }) {
  if (batch.status === 'cancelled') return <Status value="cancelled" />
  const running = step.status === 'in-process'
  const late = timing(step, now).remaining < 0
  if (late) return <span className="status batch-late">{running ? 'Running late' : 'Finished late'}</span>
  if (running) return <span className="status in-process">Running</span>
  if (batch.status === 'in-process' && step.sequence === batch.steps_done + 2) return <span className="status">Up next</span>
  return <Status value={step.status} />
}

function StepTimes({ step, now, plan, index }) {
  const { planned, elapsed, startDelta, remaining } = timing(step, now)
  const running = step.status === 'in-process'
  const late = remaining < 0
  const round = plan?.steps?.[index]
  return <>
    <div className="batch-timing">
      {elapsed != null && <div>
        <small>{running ? 'Elapsed time' : 'Time taken'}</small>
        <b className="batch-elapsed">{timer(elapsed)}</b>
      </div>}
      {remaining != null && <div>
        <small>{running ? late ? 'Past planned finish' : 'To planned finish' : 'Finish'}</small>
        <b className={late ? 'negative' : ''}>
          {running ? duration(remaining) : late ? duration(remaining) + ' late' : 'On time'}
        </b>
      </div>}
      <div><small>Planned duration</small><b>{duration(planned)}</b>
        {round && <small>{plan.count} × {qty(round.duration_minutes)} min</small>}
      </div>
    </div>
    <div className="batch-times">
      <div><small>Planned start</small>{date(step.planned_start)}</div>
      <div><small>Actual start</small>{date(step.started_at)}
        {startDelta != null && <strong className={startDelta > 0 ? 'batch-delay' : ''}>
          {startDelta === 0 ? 'On time' : duration(startDelta) + (startDelta > 0 ? ' late' : ' early')}
        </strong>}
      </div>
      <div><small>Planned finish</small>{date(step.planned_end)}</div>
      {step.completed_at && <div><small>Actual finish</small>{date(step.completed_at)}</div>}
    </div>
  </>
}

const teamName = step => step.employees.map(e => e.name).join(', ') || 'Unassigned'

function BatchStep({ batch, step, index, inventory, info, now, action }) {
  const next = batch.steps[index + 1]
  const open = batch.status !== 'cancelled' && step.status !== 'completed'
  return <div id="step-details">
    <Panel title={step.step_name} actions={<><StepStatus {...{ batch, step, now }} />{action}</>}>
      <div className="batch-work">
        <div className="batch-team">
          <div><small>{step.status === 'completed' ? 'Worked by' : 'Assigned to'}</small><b>{teamName(step)}</b></div>
          <div><small>Machine</small><b>{step.machine?.name || 'None'}</b></div>
        </div>
        {step.instruction && <p className="notice">{step.instruction}</p>}
        <StepTimes {...{ step, now, index }} plan={info.plan} />
      </div>
      {step.materials.length ? <Table columns={['Material', 'Planned', 'In stock', 'Used']} rows={step.materials}
        cells={m => [m.name, qty(m.planned_qty) + ' ' + m.base_unit,
          <Stock key="stock" inventory={inventory} material={m} needed={open ? m.planned_qty : null} />,
          m.used_qty == null ? '—' : qty(m.used_qty) + ' ' + m.base_unit]} /> :
        <div className="batch-empty"><small>No materials planned for this step.</small>
          {info.product && <Link to={'/tenant/products/' + info.product.id} state={{ stepId: info.plan?.steps?.[index]?.id }}>
            Edit recipe for future batches
          </Link>}
        </div>}
      {step.status === 'in-process' && next && <div className="batch-actions">
        <small>Up next</small> <b>{next.step_name} · {teamName(next)}</b>
      </div>}
    </Panel>
  </div>
}

function Batch({ batch, saved, reload }) {
  const [editing, edit] = useState(false)
  const [selected, select] = useState(null)
  const [now, setNow] = useState(Date.now)
  const { state } = useLocation()
  const orderId = batch.order_id ?? state?.order
  const info = useBatchData(batch, orderId)
  const inventory = useInventory(batch, editing)
  const running = batch.steps.find(s => s.status === 'in-process')
  const lastDone = batch.steps.findLast(s => s.status === 'completed')
  const current = batch.steps.find(s => s.id === selected) ?? running ?? lastDone ?? batch.steps[0]
  const canUndo = lastDone && (!batch.order_id || (info.order && info.order.order_status !== 'delivered'))

  useEffect(() => {
    const clock = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(clock)
  }, [])

  function updated(data) {
    select(null)
    saved(data)
  }

  async function change(path) {
    const { data } = await api.post('/tenant/batch/' + path)
    updated(data)
  }

  let action
  if (batch.status === 'planned') {
    action = current === batch.steps[0]
      ? <Action className="primary" run={() => change(batch.id + '/start')}>Start batch</Action>
      : <button onClick={() => select(null)}>Back to first step</button>
  } else if (running) {
    action = current === running
      ? <button className="primary" onClick={() => edit(true)}>Complete step</button>
      : <button onClick={() => select(null)}>Back to {running.step_name}</button>
  }

  return <div className="batch-page">
    <Title title={batch.product_name} back={['batches', 'Assembly line']}>
      <time className="batch-clock"><Icon d="M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 6v6l4 2" />
        {new Date(now).toLocaleTimeString('en-IN', { timeZoneName: 'short' })}</time>
      <button onClick={reload}>Refresh</button>
    </Title>
    <div className="actions batch-code">
      <b>{batch.batch_code}</b>
      <Status value={batch.status} />
      {!batch.order_id && <span>For stock</span>}
    </div>
    <Warnings items={batch.warnings} />
    <BatchSummary {...{ batch, info, orderId, now }} />
    {current && <div className="step-layout">
      <Stepper title="Production steps" steps={batch.steps} current={current} select={select}
        actions={<small>{batch.steps_done} of {batch.steps_total} done</small>}>
        {s => <>
          <StepStatus step={s} batch={batch} now={now} />
          <small>{teamName(s)}</small>
          <small>{s.started_at ? 'Started ' + date(s.started_at) : 'Planned ' + date(s.planned_start)}</small>
        </>}
      </Stepper>
      <BatchStep step={current} index={batch.steps.indexOf(current)} {...{ batch, now, inventory, info, action }} />
    </div>}
    {canUndo && <div className="batch-undo">
      <Action confirm="Undo this step and reverse its stock changes?" run={() => change('step/' + lastDone.id + '/undo')}>Undo last step</Action>
    </div>}
    {editing && running && <Load paths={['employee', 'machine']} close={() => edit(false)}>{([employees, machines]) =>
      <CompleteStep {...{ batch, inventory, employees, machines }} step={running} close={() => edit(false)} saved={updated} />
    }</Load>}
  </div>
}

export default function BatchDetail() {
  const { batchId } = useParams()
  return <Load paths={['batch/' + batchId]}>{([batch], reload, replace) =>
    <Batch batch={batch} reload={reload} saved={result => replace([result])} />
  }</Load>
}
