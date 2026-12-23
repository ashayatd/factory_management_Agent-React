import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api, { getErrorMessage, saveToken } from '../api/api'
import factoryDrawing from '../assets/factory-blueprint.svg'
import './AuthPage.css'

function Icon({ path }) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  )
}

export default function AuthPage({ portal, register = false }) {
  const manager = portal === 'tenant'
  const mode = register ? 'register' : 'login'
  const registration = manager ? 'Register your factory' : 'Create an account'
  const navigate = useNavigate()
  const { state } = useLocation()
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    const fields = Object.fromEntries(new FormData(event.currentTarget))
    if (!fields.mobile?.trim()) delete fields.mobile
    setError('')
    setSubmitting(true)
    try {
      const endpoint = manager ? '/auth/manager' : '/customer'
      const { data } = await api.post(`${endpoint}/${mode}`, fields)
      if (register) {
        navigate(`/${portal}/login`, { replace: true, state: { registeredEmail: fields.email } })
      } else if (data.token) {
        saveToken(portal, data.token)
        navigate(manager ? '/tenant/orders' : '/customer/products', { replace: true })
      } else {
        setError('Sign-in failed. The server returned no token.')
      }
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth">
      <section className="auth-panel">
        <div className="auth-brand">
          <div className="auth-logo">
            <img src="/factory.svg" width="36" height="36" alt="" />
            Factory ERP
          </div>
          <img className="auth-drawing" src={factoryDrawing} alt="" />
          <div className="auth-caption">
            <strong>{manager ? 'Factory management' : 'Customer portal'}</strong>
            <p>{manager ? 'Manage orders, production and inventory.' : 'Browse products and track your orders.'}</p>
          </div>
        </div>

        <div className="auth-content">
          <nav aria-label="Account type">
            <Link to={`/tenant/${mode}`} aria-current={manager ? 'page' : undefined}>
              <Icon path="M3 21V10l7-4v5l7-4v5h4v9H3Zm15-9V3h3v9M7 16v1m5-1v1m5-1v1" />
              Factory manager
            </Link>
            <Link to={`/customer/${mode}`} aria-current={!manager ? 'page' : undefined}>
              <Icon path="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4.5 21v-1a6 6 0 0 1 6-6h3a6 6 0 0 1 6 6v1" />
              Customer
            </Link>
          </nav>

          <h1>{register ? registration : 'Sign in'}</h1>
          <form onSubmit={handleSubmit}>
            {state?.registeredEmail && !error && <p role="status">Account created. Sign in to continue.</p>}
            {register && manager && (
              <div className="auth-pair">
                <label>Business name
                  <input name="b_name" maxLength={150} placeholder="e.g. Sunrise Mills" autoComplete="organization" required />
                </label>
                <label>Category
                  <input name="category" maxLength={100} placeholder="e.g. Textiles" required />
                </label>
              </div>
            )}
            {register && (
              <div className="auth-pair">
                <label>{manager ? 'Manager name' : 'Full name'}
                  <input name="name" maxLength={150} placeholder="Your full name" autoComplete="name" required />
                </label>
                <label>Mobile <span>(optional)</span>
                  <input name="mobile" type="tel" maxLength={20} placeholder="Mobile number" autoComplete="tel" />
                </label>
              </div>
            )}
            <div>
              <label htmlFor="email">Email address</label>
              <div className="auth-input">
                <Icon path="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 7l9 6 9-6" />
                <input id="email" name="email" type="email" placeholder="you@example.com"
                  defaultValue={state?.registeredEmail} autoComplete="email" required />
              </div>
            </div>
            <div>
              <label htmlFor="password">Password</label>
              <div className="auth-input">
                <Icon path="M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Zm1 0V7a5 5 0 0 1 10 0v3m-5 5v2" />
                <input id="password" name="password" type={showPassword ? 'text' : 'password'} required
                  autoComplete={register ? 'new-password' : 'current-password'}
                  minLength={register ? 8 : undefined} maxLength={register ? 72 : undefined}
                  placeholder={register ? 'At least 8 characters' : 'Enter your password'} />
                <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}>
                  <Icon path={showPassword
                    ? 'M3 3l18 18M9 5.5a12 12 0 0 1 13 6.5 16 16 0 0 1-3 4M6 6.5A16 16 0 0 0 2 12q7 11 16 5.5M10 10a3 3 0 0 0 4 4'
                    : 'M2 12Q12-3 22 12 12 27 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z'} />
                </button>
              </div>
            </div>
            {error && <p role="alert">{error}</p>}
            <button className="auth-submit" type="submit" disabled={submitting}>
              {submitting ? 'Please wait…' : register ? 'Create account' : 'Sign in'}
              <Icon path="M4 12h16m-6-6 6 6-6 6" />
            </button>
          </form>
          <p className="auth-switch">
            {register ? 'Already have an account?' : 'New to Factory ERP?'}{' '}
            <Link to={`/${portal}/${register ? 'login' : 'register'}`}>
              {register ? 'Sign in' : registration}
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}
