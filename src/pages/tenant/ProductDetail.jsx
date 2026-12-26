import { useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import api from '../../api/api'
import { qty, update } from './format'
import { Action, Editor, Field, Icon, Load, MachinePicker, Panel, Table, Team, Title } from './ui'
import Stepper from './Stepper'
import './productDetail.css'

function StepEditor({ step, product, machines, employees, path, close, saved }) {
  async function save(values, form) {
    values.machine_id = Number(values.machine_id) || null
    values.employee_ids = form.getAll('employee_ids').map(Number)
    if (step.id) {
      await update(path + '/steps/' + step.id, step, values)
      saved(step.id)
    } else {
      const { data } = await api.post('/tenant/' + path + '/steps', values)
      saved(data.id)
    }
  }
  return <Editor title={step.id ? 'Edit step' : 'Add step'} wide onClose={close} onSave={save}>
    <p className="notice">All times are in minutes for one run of this step.</p>
    <Field name="step_name" label="Step name" value={step.step_name} maxLength={150} />
    <div className="fields">
      <Field name="batch_capacity" label={'Capacity per run (' + product.unit + ')'} type="number" min={1} max={1000000} optional
        value={step.batch_capacity} hint={'Empty = product\'s batch size (' + qty(product.standard_batch_size) + ' ' + product.unit + ')'} />
      <Field name="duration_minutes" label="Minutes per run" type="number" max={100000} value={step.duration_minutes} />
      <MachinePicker machines={machines} value={step.machine_id} />
      <Field name="machine_minutes" label="Machine minutes" type="number" max={100000} value={step.machine_minutes ?? 0} />
      <Field name="employees_required" label="Employees required" type="number" max={1000} value={step.employees_required ?? 0} />
      <Field name="employee_minutes" label="Employee minutes" type="number" max={100000} value={step.employee_minutes ?? 0} />
    </div>
    <Field name="required_skill" label="Skill (optional)" optional maxLength={100} value={step.required_skill} />
    <Field name="instruction" label="Instruction (optional)" type="textarea" optional maxLength={300} value={step.instruction} />
    <Team title="Usual team" employees={employees} ids={step.employee_ids} />
  </Editor>
}

function RecipeEditor({ row, materials, steps, path, close, saved }) {
  const [selected, select] = useState(row.raw_material_id)
  const material = materials.find(m => m.id === selected)
  async function save(values) {
    const step_id = row.id ? Number(values.step_id) : row.step_id
    if (row.id) await update(path + '/recipe/' + row.id, row, { ...values, step_id })
    else await api.post('/tenant/' + path + '/recipe', { ...values, step_id, raw_material_id: selected })
    saved(step_id)
  }
  return <Editor title={row.id ? 'Edit material' : 'Add material'} onClose={close} onSave={save} disabled={!selected}>
    {row.id ? <>
      <b>{row.material_name}</b>
      <Field name="step_id" label="Step" value={row.step_id}>
        {steps.map(s => <option key={s.id} value={s.id}>{s.step_name}</option>)}
      </Field>
    </> : <Field label="Raw material" onChange={e => select(Number(e.target.value))}>
      <option value="">Select material</option>
      {materials.map(m => <option key={m.id} value={m.id}>{m.name} ({m.base_unit})</option>)}
    </Field>}
    {!materials.length && <Link to="/tenant/purchases">Add raw materials from a purchase first</Link>}
    <Field label={'Quantity per unit' + (material ? ' (' + material.base_unit + ')' : '')}
      name="qty_per_unit" type="number" step="0.0001" min="0.0001" value={row.qty_per_unit} />
    <Field label="Wastage (%)" name="wastage_pct" type="number" step="0.01" max={100} value={row.wastage_pct ?? 0} />
  </Editor>
}

function StepDetails({ product, steps, current, machines, employees, path, saved, select, editStep, editRecipe }) {
  const details = useRef(null)
  const index = steps.indexOf(current)
  const previous = steps[index - 1]
  const next = steps[index + 1]
  const machine = machines.find(m => m.id === current.machine_id)
  const team = current.employee_ids.map(id => employees.find(e => e.id === id)?.name || '#' + id)

  function browse(destination) {
    select(destination.id)
    details.current.focus({ preventScroll: true })
    if (details.current.getBoundingClientRect().top < 56) details.current.scrollIntoView()
  }

  async function remove(route, selected = current.id) {
    await api.delete('/tenant/' + path + route)
    saved(selected)
  }

  async function move(destination) {
    await update(path + '/steps/' + current.id, current, { sequence: destination.sequence })
    saved(current.id)
  }

  return <section id="step-details" ref={details} tabIndex={-1} aria-label={current.step_name}>
    <Panel key={current.id} title={current.step_name} actions={<>
      <Action aria-label={'Move ' + current.step_name + ' up'} title="Move up" disabled={!previous} run={() => move(previous)}>
        <Icon d="M12 20V4m-7 7 7-7 7 7" />
      </Action>
      <Action aria-label={'Move ' + current.step_name + ' down'} title="Move down" disabled={!next} run={() => move(next)}>
        <Icon d="M12 4v16m-7-7 7 7 7-7" />
      </Action>
      <button onClick={() => editStep(current)}>Edit step</button>
      <Action className="danger" confirm={'Delete ' + current.step_name + ' and all its recipe materials?'}
        run={() => remove('/steps/' + current.id, (next ?? previous)?.id ?? null)}>Delete step</Action>
    </>}>
      <div className="summary">
        <div><small>Per run</small>{qty(current.duration_minutes)} min · {qty(current.batch_capacity ?? product.standard_batch_size)} {product.unit} per run</div>
        <div><small>Skill</small>{current.required_skill || 'Any'}</div>
        <div><small>Machine</small>{machine?.name || 'None'} · {current.machine_minutes} min</div>
        <div><small>Employees</small>{current.employees_required} required · {current.employee_minutes} min</div>
        <div><small>Usual team</small>{team.join(', ') || 'None'}</div>
      </div>
      {current.instruction && <p className="notice">{current.instruction}</p>}
      <div className="row recipe-heading">
        <h3>Recipe materials</h3>
        <button onClick={() => editRecipe({ step_id: current.id })}>+ Add material</button>
      </div>
      {current.materials.length ? <Table rows={current.materials} columns={['Material', 'Quantity per unit', 'Wastage', 'Actions']}
        cells={m => [m.material_name, qty(m.qty_per_unit) + ' ' + m.base_unit, qty(m.wastage_pct) + '%',
          <div key="actions" className="actions">
            <button onClick={() => editRecipe(m)}>Edit</button>
            <Action className="danger" confirm={'Remove ' + m.material_name + ' from this step?'}
              run={() => remove('/recipe/' + m.id)}>Remove</Action>
          </div>]} /> : <div className="pad"><small>No materials in this step.</small></div>}
      {steps.length > 1 && <div className="step-pagination">
        <button disabled={!previous} onClick={() => browse(previous)}>← Previous</button>
        <small>Step {index + 1} of {steps.length}</small>
        <button disabled={!next} onClick={() => browse(next)}>Next →</button>
      </div>}
    </Panel>
  </section>
}

export default function ProductDetail() {
  const path = 'product/' + useParams().productId
  const { state } = useLocation()
  const [step, editStep] = useState(null)
  const [recipe, editRecipe] = useState(null)
  const [selectedId, select] = useState(state?.stepId ?? null)

  return <Load paths={[path, path + '/steps', 'employee', 'machine', 'raw-material']}>
    {([product, steps, employees, machines, materials], reload) => {
      const current = steps.find(s => s.id === selectedId) ?? steps[0]
      function saved(id) {
        select(id)
        reload()
      }
      return <>
        <Title title={product.name} back={['products', 'Products']}>
          <button className="primary" onClick={() => editStep({})}>+ Add step</button>
        </Title>
        <Panel><div className="summary product-summary">
          <div><small>SKU</small><b>{product.sku}</b></div>
          <div><small>Standard batch</small><b>{qty(product.standard_batch_size)} {product.unit}</b></div>
          <div><small>Minutes for one run of each step</small><b>{steps.reduce((sum, s) => sum + s.duration_minutes, 0)} min</b></div>
          <div><small>Total steps</small><b>{steps.length}</b></div>
        </div></Panel>
        {!current ? <p className="notice">Add a manufacturing step before planning production for this product.</p> :
          <div className="step-layout product-steps">
            <Stepper title="Manufacturing steps" steps={steps} current={current} select={select}>
              {s => <small>{qty(s.duration_minutes)} min · {s.materials.length} {s.materials.length === 1 ? 'material' : 'materials'}</small>}
            </Stepper>
            <StepDetails {...{ product, steps, current, machines, employees, path, saved, select, editStep, editRecipe }} />
          </div>}
        {step && <StepEditor {...{ step, product, machines, employees, path, saved }} close={() => editStep(null)} />}
        {recipe && <RecipeEditor row={recipe} {...{ materials, steps, path, saved }} close={() => editRecipe(null)} />}
      </>
    }}
  </Load>
}
