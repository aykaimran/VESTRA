/**
 * The login page. Validates on submit, then hands the returned user and token
 * to AuthContext before redirecting home.
 */

import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import TextField from './TextField'
import GoogleButton from './GoogleButton'
import { login } from '../api/auth'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/


export default function Login() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login: setAuthUser } = useAuth()
  const { toast } = useToast()

  // Set when the visitor was sent here mid-task — from the cart, say. Only a
  // path from our own routes is ever placed here, and anything else falls back
  // home rather than being followed.
  const from = typeof location.state?.from === 'string' && location.state.from.startsWith('/')
    ? location.state.from
    : '/'
  const [values, setValues] = useState({ identifier: '', password: '' })
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ loading: false, error: '' })

  const validate = ({ identifier, password }) => {
    const next = {}
    if (!identifier.trim()) next.identifier = 'Email is required.'
    else if (!EMAIL_REGEX.test(identifier.trim()))
      next.identifier = 'Enter a valid email address.'

    if (!password) next.password = 'Password is required.'
    return next
  }

  const handleChange = (e) => {
    const { id, value } = e.target
    setValues((prev) => ({ ...prev, [id]: value }))
    setErrors((prev) => (prev[id] ? { ...prev, [id]: undefined } : prev))
    setStatus((prev) => (prev.error ? { ...prev, error: '' } : prev))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = validate(values)
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setStatus({ loading: true, error: '' })
    try {
      const data = await login({ email: values.identifier.trim(), password: values.password, })
      setAuthUser(data.user, data.token)
      setStatus({ loading: false, error: '' })
      // Greet by first name only, and fall back to a plain confirmation rather
      // than an empty greeting if the account has no name on it.
      // `Name`, not `name` — /api/auth/login returns the User row, whose columns
      // are capitalised (see models/User.js).
      const firstName = data.user?.Name?.trim().split(' ')[0]
      toast(firstName ? `Welcome back, ${firstName}.` : 'You are signed in.')
      // replace, so Back from the cart does not return to a login form the
      // visitor has already completed.
      navigate(from, { replace: true })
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
          className="w-full rounded-lg bg-cream py-3 text-sm font-medium tracking-wide text-ink transition-colors duration-200 hover:bg-sand cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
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
          state={location.state}
          className="font-medium text-cream underline-offset-4 transition-colors hover:underline cursor-pointer"
        >
          Sign Up
        </Link>
      </p>
    </AuthLayout>
  )
}
