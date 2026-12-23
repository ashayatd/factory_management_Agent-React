import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import api, { getErrorMessage } from '../../api/api'
import { changes } from '../tenant/format'
import { Field, Panel, Title } from '../tenant/ui'

export default function Profile() {
  const { customer, updateProfile } = useOutletContext()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function save(event) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const patch = changes(customer, {
      name: fields.get('name').trim(),
      mobile: fields.get('mobile').trim() || null,
    })
    if (!Object.keys(patch).length) {
      setMessage('No changes to save.')
      return
    }
    setBusy(true)
    try {
      const { data } = await api.patch('/customer/profile', patch)
      updateProfile(data)
      setMessage('Profile saved.')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return <div className="customer-profile">
    <Title title="My profile" />
    <Panel title="Contact details">
      <form className="pad stack" onSubmit={save} onChange={() => { setMessage(''); setError('') }}>
        <Field name="name" label="Full name" value={customer.name} autoComplete="name" maxLength={150} disabled={busy} />
        <Field label="Email address (read only)" value={customer.email} type="email" readOnly />
        <Field name="mobile" label="Mobile (optional)" value={customer.mobile} type="tel" autoComplete="tel"
          optional maxLength={20} disabled={busy} />
        {error && <p className="notice fail" role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
        <div><button type="submit" className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></div>
      </form>
    </Panel>
  </div>
}
