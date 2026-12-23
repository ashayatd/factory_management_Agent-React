import axios from 'axios'

// Every API call of the app goes through this file.
// Vite sends /api/... to the FastAPI server (see vite.config.js).
const api = axios.create({ baseURL: '/api' })

// LALA and the customer log in separately, so each side has its own token.
// side is 'tenant' or 'customer'.
export function saveToken(side, token) {
  localStorage.setItem(`${side}_token`, token)
}

export function getToken(side) {
  return localStorage.getItem(`${side}_token`)
}

export function removeToken(side) {
  localStorage.removeItem(`${side}_token`)
}

function getSide(url) {
  return url.startsWith('/customer') ? 'customer' : 'tenant'
}

// Before every request: add the token of the right side.
api.interceptors.request.use((config) => {
  if (config.url.endsWith('/login') || config.url.endsWith('/register')) return config
  const token = getToken(getSide(config.url))
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// After every answer: an expired token means logging in again.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url ?? ''
    // On the login page itself, 401 only means a wrong password.
    if (error.response?.status === 401 && !url.endsWith('/login')) {
      const side = getSide(url)
      removeToken(side)
      window.location.href = `/${side}/login`
    }
    return Promise.reject(error)
  },
)

// The text to show to the user when a request fails.
export function getErrorMessage(error) {
  const detail = error.response?.data?.detail
  if (typeof detail === 'string') {
    return detail
  }
  if (Array.isArray(detail)) {
    // A wrong field: { loc: ['body', 'email'], msg: '...' }
    return detail.map((row) => `${row.loc.at(-1)}: ${row.msg}`).join('\n')
  }
  return 'Something went wrong. Please try again.'
}

export default api
