/**
 * @file Login page (route: /login).
 *
 * Validates on submit rather than on change, then calls the auth API and stores
 * the returned user in AuthContext before redirecting home.
 *
 * The field is named `identifier` rather than `email` to leave room for logging
 * in by username later; the API is only sent an email today.
 */

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import TextField from './TextField'
import GoogleButton from './GoogleButton'
import { login } from '../api/auth'
import { useAuth } from '../context/AuthContext'

/** Pragmatic email shape check — the server is the real authority. */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * @returns {JSX.Element}
 */
export default function Login() {
  const navigate = useNavigate()
  const { login: setAuthUser } = useAuth()
  const [values, setValues] = useState({ identifier: '', password: '' })
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ loading: false, error: '' })

  /**
   * @param {{ identifier: string, password: string }} fields
   * @returns {Record<string, string>} Field id → error message; empty if valid.
   */
  const validate = ({ identifier, password }) => {
    const next = {}
    if (!identifier.trim()) next.identifier = 'Email is required.'
    else if (!EMAIL_REGEX.test(identifier.trim()))
      next.identifier = 'Enter a valid email address.'

    if (!password) next.password = 'Password is required.'
    return next
  }

  /**
   * Updates the edited field and clears any error it was showing, so a message
   * disappears as soon as the user starts correcting it.
   *
   * Relies on each TextField's `id` matching its key in `values`.
   *
   * @param {React.ChangeEvent<HTMLInputElement>} e
   */
  const handleChange = (e) => {
    const { id, value } = e.target
    setValues((prev) => ({ ...prev, [id]: value }))
    setErrors((prev) => (prev[id] ? { ...prev, [id]: undefined } : prev))
    setStatus((prev) => (prev.error ? { ...prev, error: '' } : prev))
  }

  /**
   * Validates, signs in, and navigates home on success. Failures are shown in
   * the form; no redirect happens.
   *
   * @param {React.FormEvent<HTMLFormElement>} e
   */
  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = validate(values)
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setStatus({ loading: true, error: '' })
    try {
      const data = await login({email: values.identifier.trim(),password: values.password,})
      setAuthUser(data.user)
      setStatus({ loading: false, error: '' })
      navigate('/')
    } catch (err) {
      setStatus({ loading: false, error: err.message })
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to your VESTRA account">
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <TextField
          id="identifier"
          label="Email"
          type="text"
          autoComplete="username"
          value={values.identifier}
          onChange={handleChange}
          error={errors.identifier}
        />

        <div>
          <TextField
            id="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={handleChange}
            error={errors.password}
          />
          <div className="mt-2 text-right">
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="cursor-not-allowed text-xs font-light text-mist/60"
            >
              Forgot Password?
            </button>
          </div>
        </div>

        {status.error && (
          <p
            role="alert"
            className="rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
          >
            {status.error}
          </p>
        )}

        <button
          type="submit"
          disabled={status.loading}
          className="w-full rounded-lg bg-cream py-3 text-sm font-medium tracking-wide text-ink transition-colors duration-200 hover:bg-sand disabled:cursor-not-allowed disabled:opacity-60"
        >
          {status.loading ? 'Signing in…' : 'Login'}
        </button>
      </form>

      {/* Divider */}
      <div className="my-6 flex items-center gap-4">
        <span className="h-px flex-1 bg-white/10" />
        <span className="text-xs font-light uppercase tracking-wider text-mist">
          or
        </span>
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <GoogleButton label="Sign in with Google" />

      <p className="mt-8 text-center text-sm font-light text-mist">
        Don&apos;t have an account?{' '}
        <Link
          to="/signup"
          className="font-medium text-cream underline-offset-4 transition-colors hover:underline"
        >
          Sign Up
        </Link>
      </p>
    </AuthLayout>
  )
}
