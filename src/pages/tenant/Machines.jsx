import { useState } from 'react'
import api from '../../api/api'
import { label, money, qty, update } from './format'
import { Editor, Field, List, Load, Status, Title } from './ui'

const statuses = ['available', 'maintenance', 'retired']

export default function Machines() {
  const [machine, edit] = useState(null)
  return <Load paths={['machine']}>{([machines], reload) => <>
    <Title title="Machines"><button className="primary" onClick={() => edit({})}>+ Add machine</button></Title>
    <List rows={machines} search={m => [m.name, m.notes]} statuses={statuses} empty="No machines added yet."
      columns={['Machine', 'Cost per hour', 'Capacity per batch', 'Status', 'Notes', 'Action']}
      cells={m => [<b key="name">{m.name}</b>, money(m.operating_cost_per_hour), qty(m.capacity_per_batch),
        <Status key="status" value={m.status} />, m.notes, <button key="edit" onClick={() => edit(m)}>Edit</button>]} />
    {machine && <Editor title={machine.id ? 'Edit machine' : 'Add machine'} onClose={() => edit(null)}
      onSave={async values => {
        if (machine.id) await update('machine/' + machine.id, machine, values)
        else await api.post('/tenant/machine', values)
        reload()
      }}>
      <Field name="name" label="Machine name" value={machine.name} maxLength={150} />
      <div className="fields">
        <Field name="operating_cost_per_hour" label="Cost per hour (₹)" type="number" step="0.01" value={machine.operating_cost_per_hour} />
        <Field name="capacity_per_batch" label="Capacity per batch" type="number" min={1} max={1000000} value={machine.capacity_per_batch} />
      </div>
      {machine.id && <Field name="status" label="Status" value={machine.status}>
        {statuses.map(s => <option key={s} value={s}>{label(s)}</option>)}
      </Field>}
      <Field name="notes" label="Notes (optional)" optional value={machine.notes} />
    </Editor>}
  </>}</Load>
}
