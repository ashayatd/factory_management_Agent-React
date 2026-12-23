import { useEffect, useState } from 'react'
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { getToken, removeToken } from '../api/api'
import { Icon } from './tenant/ui'
import './tenant/tenant.css'

export default function PortalLayout({ portal, groups, children }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  if (!getToken(portal)) return <Navigate to={'/' + portal + '/login'} replace />
  return (
    <div className="erp" onKeyDown={e => { if (e.key === 'Escape') setOpen(false) }}>
      <header className="appbar">
        <button className="menu-toggle" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          <Icon d="M3 6h18M3 12h18M3 18h18" />
        </button>
        <img src="/factory.svg" alt="" width="30" height="30" />
        <strong>Factory ERP</strong>
        <span>{portal === 'tenant' ? 'Factory manager' : 'Customer'}</span>
        <button onClick={() => { removeToken(portal); navigate('/' + portal + '/login', { replace: true }) }}>
          <Icon d="M10 3H4v18h6m-1-9h12m-5-5 5 5-5 5" />Sign out
        </button>
      </header>
      {open && <div className="menu-shade" onClick={() => setOpen(false)} />}
      <nav className={'appnav' + (open ? ' open' : '')} aria-label={portal === 'tenant' ? 'Factory menu' : 'Customer menu'}>
        {groups.map(([name, links]) => <section key={name}>
          <h2>{name}</h2>
          {links.map(([path, label, d]) => (
            <NavLink key={path} to={'/' + portal + '/' + path} onClick={() => setOpen(false)}>
              <Icon d={d} />{label}
            </NavLink>
          ))}
        </section>)}
      </nav>
      <main>{children ?? <Outlet key={pathname} />}</main>
    </div>
  )
}
