import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Seo } from '../lib/Seo'
import { useAuth } from '../lib/auth'
import { ApiError, IS_STATIC_DEMO } from '../lib/api'
import { SmartImage } from '../components/SmartImage'
import { StaticNotice } from '../components/StaticNotice'

function AuthAside() {
  return (
    <aside className="auth__aside">
      <SmartImage
        src="/images/hero/welcome-interior.jpg"
        alt="A quiet guest room corner in warm afternoon light"
        sizes="(max-width: 1100px) 0px, 45vw"
        priority
      />
      <div className="auth__aside-content">
        <span className="logo__word" style={{ fontSize: '1.4rem' }}>
          Maison Élysée
        </span>
        <blockquote>“A house that remembers you.”</blockquote>
        <p>Mahé · Seychelles</p>
      </div>
    </aside>
  )
}

export function Login() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next') || ''
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user) {
      navigate(next || (user.role === 'admin' ? '/admin' : '/account'), { replace: true })
    }
  }, [navigate, next, user])

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (IS_STATIC_DEMO) {
      setError('Guest accounts require the full-stack deployment.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const loggedIn = await login(email.trim(), password)
      navigate(next || (loggedIn.role === 'admin' ? '/admin' : '/account'), { replace: true })
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : 'We could not sign you in. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Seo
        title="Guest Sign In"
        description="Sign in to your Maison Élysée guest account to view and manage your reservations."
        path="/login"
        noIndex
      />
      <div className="auth">
        <AuthAside />
        <main className="auth__main">
          <div className="auth__card">
            <Link to="/" className="text-link" style={{ justifySelf: 'start' }}>
              ← Back to the Maison
            </Link>
            <span className="eyebrow">Guest account</span>
            <h1>Welcome back.</h1>
            <p>Sign in to view your reservations and the details of your stay.</p>

            <StaticNotice compact />

            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : null}

            <form className="form" onSubmit={onSubmit} noValidate>
              <div className="field">
                <label htmlFor="login-email">Email</label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="login-password">Password</label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="btn btn--solid btn--wide"
                disabled={loading || IS_STATIC_DEMO}
              >
                {IS_STATIC_DEMO ? 'Sign-in unavailable in preview' : loading ? 'Signing in' : 'Sign in'}
              </button>
            </form>

            <p className="auth__switch">
              New to the Maison? <Link to="/register">Create an account</Link>
            </p>
          </div>
        </main>
      </div>
    </>
  )
}

export function Register() {
  const { register, user } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next') || '/account'
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm: '',
    phone: '',
  })
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (user) navigate(next, { replace: true })
  }, [navigate, next, user])

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value }))
    setFieldErrors((current) => ({ ...current, [key]: '' }))
    setError('')
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (IS_STATIC_DEMO) {
      setError('Guest accounts require the full-stack deployment.')
      return
    }
    const errors: Record<string, string> = {}
    if (form.name.trim().length < 2) errors.name = 'Enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = 'Enter a valid email address.'
    }
    if (form.password.length < 8) errors.password = 'Use at least 8 characters.'
    else if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      errors.password = 'Include at least one letter and one number.'
    }
    if (form.confirm !== form.password) errors.confirm = 'The passwords do not match.'
    setFieldErrors(errors)
    if (Object.keys(errors).length) return

    setLoading(true)
    setError('')
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim() || undefined,
      })
      navigate(next, { replace: true })
    } catch (requestError) {
      if (requestError instanceof ApiError) {
        setError(requestError.message)
        if (requestError.details) {
          const map: Record<string, string> = {}
          requestError.details.forEach((detail) => {
            map[detail.field] = detail.message
          })
          setFieldErrors(map)
        }
      } else {
        setError('We could not create your account. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <Seo
        title="Create a Guest Account"
        description="Create a Maison Élysée guest account to keep your reservations in one place."
        path="/register"
        noIndex
      />
      <div className="auth">
        <AuthAside />
        <main className="auth__main">
          <div className="auth__card">
            <Link to="/" className="text-link" style={{ justifySelf: 'start' }}>
              ← Back to the Maison
            </Link>
            <span className="eyebrow">Guest account</span>
            <h1>A quiet place to keep them.</h1>
            <p>Create an account to keep your reservations and details together.</p>

            <StaticNotice compact />

            {error ? (
              <p className="form-error" role="alert">
                {error}
              </p>
            ) : null}

            <form className="form" onSubmit={onSubmit} noValidate>
              <div className={`field${fieldErrors.name ? ' field--invalid' : ''}`}>
                <label htmlFor="register-name">Full name</label>
                <input
                  id="register-name"
                  autoComplete="name"
                  value={form.name}
                  onChange={(event) => update('name', event.target.value)}
                  required
                />
                {fieldErrors.name ? <span className="field__error">{fieldErrors.name}</span> : null}
              </div>
              <div className={`field${fieldErrors.email ? ' field--invalid' : ''}`}>
                <label htmlFor="register-email">Email</label>
                <input
                  id="register-email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(event) => update('email', event.target.value)}
                  required
                />
                {fieldErrors.email ? (
                  <span className="field__error">{fieldErrors.email}</span>
                ) : null}
              </div>
              <div className={`field${fieldErrors.password ? ' field--invalid' : ''}`}>
                <label htmlFor="register-password">Password</label>
                <input
                  id="register-password"
                  type="password"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(event) => update('password', event.target.value)}
                  required
                />
                {fieldErrors.password ? (
                  <span className="field__error">{fieldErrors.password}</span>
                ) : (
                  <span className="field__hint">At least 8 characters, with a letter and a number.</span>
                )}
              </div>
              <div className={`field${fieldErrors.confirm ? ' field--invalid' : ''}`}>
                <label htmlFor="register-confirm">Confirm password</label>
                <input
                  id="register-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={form.confirm}
                  onChange={(event) => update('confirm', event.target.value)}
                  required
                />
                {fieldErrors.confirm ? (
                  <span className="field__error">{fieldErrors.confirm}</span>
                ) : null}
              </div>
              <div className="field">
                <label htmlFor="register-phone">
                  Telephone <span className="optional">optional</span>
                </label>
                <input
                  id="register-phone"
                  type="tel"
                  autoComplete="tel"
                  value={form.phone}
                  onChange={(event) => update('phone', event.target.value)}
                />
              </div>
              <button
                type="submit"
                className="btn btn--solid btn--wide"
                disabled={loading || IS_STATIC_DEMO}
              >
                {IS_STATIC_DEMO
                  ? 'Account creation unavailable in preview'
                  : loading
                    ? 'Creating your account'
                    : 'Create account'}
              </button>
            </form>

            <p className="auth__switch">
              Already have an account? <Link to="/login">Sign in</Link>
            </p>
          </div>
        </main>
      </div>
    </>
  )
}
