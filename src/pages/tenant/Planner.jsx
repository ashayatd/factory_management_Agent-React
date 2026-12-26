import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/api'
import { date, localTime, qty } from './format'
import { Editor, Field, Load, MachinePicker, Team, Warnings } from './ui'

// Step assignments are editable after the server has supplied its defaults.
function stepChanges(form, batch) {
  if (!batch) return []
  const changed = []
  for (const step of batch.steps) {
    const key = (batch.order_item_id ?? 'stock') + ':' + step.step_id
    const employee_ids = form.getAll('team' + key).map(Number)
    const machine_id = Number(form.get('machine' + key)) || null
    const sameTeam = step.employees.length === employee_ids.length && step.employees.every(e => employee_ids.includes(e.id))
    if (!sameTeam || machine_id !== (step.machine?.id ?? null)) {
      changed.push({ step_id: step.step_id, machine_id, employee_ids })
    }
  }
  return changed
}

function Review({ batch, unit, employees, machines }) {
  return <section className="stack line-item">
    <h2>{batch.product_name} · {qty(batch.planned_qty)} {unit}</h2>
    <Warnings items={batch.warnings} />
    {batch.steps.map(step => {
      const key = (batch.order_item_id ?? 'stock') + ':' + step.step_id
      return <div className="stack" key={key}>
        <div className="row">
          <h3>{step.sequence}. {step.step_name}</h3>
          <small>{date(step.planned_start)} – {date(step.planned_end)}</small>
        </div>
        <Warnings items={step.warnings} />
        <div className="fields">
          <MachinePicker machines={machines} name={'machine' + key} value={step.machine?.id} />
          <Team employees={employees} name={'team' + key} ids={step.employees.map(e => e.id)} />
        </div>
        {!!step.materials.length && <p>Materials · {step.materials.map(m => m.name + ' ' + qty(m.planned_qty) + ' ' + m.base_unit).join(', ')}</p>}
      </div>
    })}
  </section>
}

function PlanForm({ order, products, catalogue, employees, machines, defaults, close, saved }) {
  const [fromStock, setFromStock] = useState([])
  const [review, setReview] = useState(null)
  const [checked, setChecked] = useState(null)
  const [start] = useState(() => localTime())
  const base = order ? '/tenant/order/' + order.id : '/tenant/batch'

  function orderPlan(values, form) {
    const batches = order.items.filter(i => !fromStock.includes(i.id)).map(item => ({
      order_item_id: item.id,
      planned_start: new Date(values['start' + item.id]).toISOString(),
      steps: stepChanges(form, review?.original.find(b => b.order_item_id === item.id)),
    }))
    return { batches, from_stock: fromStock }
  }

  async function submit(values, form) {
    if (checked) {
      const { data } = await api.post(order ? base + '/accept' : base, checked)
      saved(data)
      return false
    }
    const body = order ? orderPlan(values, form) : {
      product_id: Number(values.product_id), qty: values.qty,
      planned_start: new Date(values.planned_start).toISOString(),
      steps: stepChanges(form, review?.original[0]),
    }
    const { data } = await api.post(base + '/plan', body)
    const batches = order ? data.batches : [data]
    setReview({ batches, original: review?.original ?? batches, warnings: order ? data.warnings : [], productId: body.product_id })
    setChecked(body)
    return false
  }

  // The plan response has no product id: find it from the order item, or the product that was planned.
  function unit(batch) {
    const id = order ? order.items.find(i => i.id === batch.order_item_id)?.product_id : review.productId
    return catalogue.find(p => p.id === id)?.unit
  }

  const action = order ? 'Accept order' : 'Create batch'
  return <Editor wide title={order ? 'Plan order #' + order.id : 'Make for stock'} onClose={close}
    submit={checked ? action : review ? 'Check again' : 'Check plan'} onSave={submit}
    disabled={!order && !products.length} onChange={() => setChecked(null)}>
    {order ? order.items.map(i => {
      const stock = products.find(p => p.product_id === i.product_id)
      return <div key={i.id} className="stack line-item">
        <div className="row">
          <b>{i.product_name} · {qty(i.qty)} ordered</b>
          <small>{qty(stock ? stock.qty - stock.reserved_qty : 0)} free in stock</small>
        </div>
        <div className="fields">
          <Field label="Supply from" name={'source' + i.id} onChange={e => {
            setFromStock(e.target.value === 'stock' ? [...fromStock, i.id] : fromStock.filter(id => id !== i.id))
            setReview(null)
          }}>
            <option value="make">Make it</option>
            <option value="stock">Give from stock</option>
          </Field>
          {!fromStock.includes(i.id) && <Field name={'start' + i.id} label="Start time" type="datetime-local" value={start} />}
        </div>
      </div>
    }) : <>
      <Field label="Product" name="product_id" value={defaults.product} onChange={() => setReview(null)}>
        <option value="">Select product</option>
        {products.map(p => <option key={p.id} value={p.id}>{p.name} · {p.sku}</option>)}
      </Field>
      {!products.length && <Link to="/tenant/products">Add a product first</Link>}
      <div className="fields">
        <Field label="Quantity" type="number" name="qty" min={1} max={1000000} value={defaults.qty ?? 1} />
        <Field label="Start time" type="datetime-local" name="planned_start" value={start} />
      </div>
    </>}
    {review && <>
      <p className="notice">{checked
        ? review.batches.length ? 'Plan checked. Review the steps below before confirming.' : 'All items will come from stock. Accepting makes this order ready for delivery.'
        : 'The plan has changed. Check again to update times and warnings.'}</p>
      <Warnings items={review.warnings} />
      {review.batches.map(b => <Review key={b.order_item_id ?? 'stock'} batch={b} unit={unit(b)} employees={employees} machines={machines} />)}
    </>}
  </Editor>
}

export default function Planner(props) {
  // Product stock has no unit, so an order plan also loads the product list.
  const paths = props.order ? ['product-stock', 'employee', 'machine', 'product'] : ['product', 'employee', 'machine']
  return <Load paths={paths} close={props.close}>
    {([products, employees, machines, catalogue = products]) =>
      <PlanForm {...props} {...{ products, catalogue, employees, machines }} />}
  </Load>
}
