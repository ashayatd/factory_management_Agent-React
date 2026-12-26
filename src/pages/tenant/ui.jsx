import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { getErrorMessage } from '../../api/api'
import { label } from './format'

export function Icon({ d }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
}

// Fetch related lists together. Ignore late responses when leaving the page.
export function Load({ paths, children, close }) {
  const key = JSON.stringify(paths.map(path => path.startsWith('/') ? path : '/tenant/' + path))
  const [result, setResult] = useState({})
  const [revision, setRevision] = useState(0)
  const reload = () => setRevision(n => n + 1)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const requests = JSON.parse(key).map(path => api.get(path, { signal }))
    Promise.all(requests).then(responses => {
      if (!signal.aborted) setResult({ key, revision, data: responses.map(r => r.data) })
    }).catch(error => {
      if (!signal.aborted) setResult({ key, revision, error: getErrorMessage(error) })
    })
    return () => controller.abort()
  }, [key, revision])

  if (key !== result.key || !result.data) {
    const failed = result.error && key === result.key && revision === result.revision
    const content = failed
      ? <div className="notice fail" role="alert">{result.error} <button type="button" onClick={reload}>Retry</button></div>
      : <div className="notice" role="status">Loading…</div>
    return close ? <Editor title={failed ? 'Could not load details' : 'Getting details'} onClose={close}>{content}</Editor> : content
  }
  return <div className="loaded" aria-busy={revision !== result.revision}>
    {children(result.data, reload, data => setResult({ key, revision, data }))}
  </div>
}

export function Title({ title, back, children }) {
  return <>
    {back && <Link className="back" to={'/tenant/' + back[0]}>← {back[1]}</Link>}
    <div className="page-title"><h1>{title}</h1><div className="actions">{children}</div></div>
  </>
}

export function Panel({ title, actions, children }) {
  return <section className="panel">
    {title && <div className="panel-title"><h2>{title}</h2><div className="actions">{actions}</div></div>}
    {children}
  </section>
}

export function Status({ value }) {
  return <span className={'status ' + value}>{label(value)}</span>
}

export function Progress({ item }) {
  const { steps_done: done, steps_total: total } = item
  if (!total) return '—'
  return <span className="progress"><progress value={done} max={total} />{done} of {total} steps</span>
}

export function Warnings({ items }) {
  if (!items?.length) return null
  return <div role="status" className="notice warning">{items.map((text, i) => <div key={i}>{text}</div>)}</div>
}

export function Table({ columns, rows, cells, empty = 'No entries yet.' }) {
  return <div className="grid-wrap"><table>
    <thead><tr>{columns.map(name => <th key={name}>{name}</th>)}</tr></thead>
    <tbody>{rows.map((row, i) => (
      <tr key={row.id ?? row.product_id ?? i}>
        {cells(row, i).map((value, index) => (
          <td key={columns[index]} data-label={columns[index]}><div>{value ?? '—'}</div></td>
        ))}
      </tr>
    ))}</tbody>
  </table>
    {!rows.length && <div className="empty">
      <Icon d="M3 13l4-8h10l4 8v6H3zM3 13h5l2 3h4l2-3h5" />
      {empty}
    </div>}
  </div>
}

export function List({ rows, search, statuses, status = row => row.status, children, ...table }) {
  const [term, setTerm] = useState('')
  const [filter, setFilter] = useState('')
  const visible = rows.filter(row => (!filter || status(row) === filter)
    && String(search(row)).toLowerCase().includes(term.trim().toLowerCase()))
  return <Panel>
    <div className="toolbar">
      <label className="search">
        <Icon d="M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 6 5 5" />
        <input type="search" aria-label="Search" placeholder="Search…" value={term} onChange={e => setTerm(e.target.value)} />
      </label>
      {statuses && <select aria-label="Filter by status" value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="">All statuses</option>
        {statuses.map(s => <option key={s} value={s}>{label(s)}</option>)}
      </select>}
      {children}
      <span className="count">{visible.length} {visible.length === 1 ? 'record' : 'records'}</span>
    </div>
    <Table {...table} rows={visible} empty={term || filter ? 'No matching records.' : table.empty} />
  </Panel>
}

export function Field({ label, children, value, optional, hint, type = 'text', ...props }) {
  const options = { defaultValue: value ?? '', required: !optional, ...props }
  return <label className="field"><span>{label}</span>
    {children ? <select {...options}>{children}</select> :
      type === 'textarea' ? <textarea rows={3} {...options} /> :
        <input type={type} min={type === 'number' ? 0 : undefined} {...options} />}
    {hint && <small>{hint}</small>}
  </label>
}

export function Lines({ children, max, items, onItemsChange }) {
  const [localItems, setLocalItems] = useState([{ key: 0 }])
  const rows = items ?? localItems
  const setRows = onItemsChange ?? setLocalItems
  return <>
    {rows.map((row, index) => <div key={row.key} className="line-item stack">
      <div className="row">
        <h3>Item {index + 1}</h3>
        {rows.length > 1 && <button type="button" className="danger"
          onClick={() => setRows(rows.filter(r => r !== row))}>Remove</button>}
      </div>
      {typeof children === 'function' ? children(row, index) : children}
    </div>)}
    <div><button type="button" disabled={rows.length >= max} onClick={() => setRows([...rows, { key: rows.at(-1).key + 1 }])}>+ Add item</button></div>
  </>
}

export function Team({ employees, ids = [], name = 'employee_ids', title = 'Team' }) {
  return <fieldset className="team"><legend>{title}</legend>
    {employees.map(e => <label key={e.id}>
      <input type="checkbox" name={name} value={e.id} defaultChecked={ids.includes(e.id)} />
      {e.name} {e.skill && <small>({e.skill})</small>}
    </label>)}
    {!employees.length && <small>No employees added yet.</small>}
  </fieldset>
}

export function MachinePicker({ machines, value, name = 'machine_id' }) {
  return <Field label="Machine" name={name} value={value} optional>
    <option value="">No machine</option>
    {machines.map(m => <option key={m.id} value={m.id}>{m.name}{m.status !== 'available' && ' · ' + label(m.status)}</option>)}
  </Field>
}

export function Action({ run, confirm, children, ...props }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function act() {
    if (confirm && !window.confirm(confirm)) return
    setBusy(true)
    setError('')
    try { await run() } catch (err) { setError(getErrorMessage(err)) }
    finally { setBusy(false) }
  }
  return <>
    <button type="button" {...props} disabled={busy || props.disabled} onClick={act}>
      {busy ? 'Please wait…' : children}
    </button>
    {error && <span role="alert" className="negative">{error}</span>}
  </>
}

export function Editor({ title, submit = 'Save', onClose, onSave, children, wide, disabled, onChange, danger,
  summary, getSaveError = getErrorMessage }) {
  const dialog = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])

  async function save(event) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const values = Object.fromEntries(fields)
    for (const key in values) {
      if (values[key] === '') values[key] = null
      else if (form.elements.namedItem(key)?.type === 'number') values[key] = Number(values[key])
    }
    setBusy(true)
    setError('')
    try {
      const result = await onSave(values, fields)
      if (result !== false) onClose()
    } catch (err) {
      setError(getSaveError(err))
    } finally {
      setBusy(false)
    }
  }

  return <dialog ref={dialog} className={wide ? 'wide' : ''} aria-label={title}
    onCancel={e => { e.preventDefault(); if (!busy) onClose() }}>
    <form onSubmit={save} onChange={event => { setError(''); onChange?.(event) }}>
      <header><h2>{title}</h2><button type="button" aria-label="Close" disabled={busy} onClick={onClose}>×</button></header>
      <div className="editor-scroll">
        <fieldset className="editor-body" disabled={busy}>{children}</fieldset>
      </div>
      {error && <div role="alert" className="notice fail">{error}</div>}
      <footer>
        {summary && <strong className="editor-summary">{summary}</strong>}
        <button type="button" disabled={busy} onClick={onClose}>Close</button>
        {onSave && <button className={danger ? 'danger' : 'primary'} type="submit" disabled={busy || disabled}>
          {busy ? 'Please wait…' : submit}
        </button>}
      </footer>
    </form>
  </dialog>
}
