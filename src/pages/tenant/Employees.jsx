import { useState } from 'react'
import api from '../../api/api'
import { money } from './format'
import { Editor, Field, List, Load, Status, Title } from './ui'

export default function Employees() {
  const [adding, setAdding] = useState(false)
  return <Load paths={['employee']}>{([employees], reload) => <>
    <Title title="Employees">
      <button className="primary" onClick={() => setAdding(true)}>+ Add employee</button>
    </Title>
    <List rows={employees} search={e => [e.name, e.skill]} empty="No employees yet. Add an employee to assign them to a step."
      columns={['Employee', 'Skill', 'Pay per hour', 'Status']}
      cells={e => [<b key="employee">{e.name}</b>, e.skill, money(e.pay_rate), <Status key="status" value={e.status} />]} />
    {adding && <Editor title="Add employee" submit="Add employee" onClose={() => setAdding(false)}
      onSave={async values => { await api.post('/tenant/employee/create', values); reload() }}>
      <Field name="name" label="Full name" maxLength={150} />
      <Field name="mobile" label="Mobile" type="tel" maxLength={20} />
      <div className="fields">
        <Field name="skill" label="Skill" maxLength={100} />
        <Field name="pay_rate" label="Pay per hour (₹)" type="number" step="0.01" />
      </div>
      <Field name="password" type="password" label="Password" autoComplete="new-password"
        minLength={8} maxLength={72} placeholder="At least 8 characters" />
    </Editor>}
  </>}</Load>
}
