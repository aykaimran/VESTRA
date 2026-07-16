/**
 * @file Signup page (route: /signup).
 *
 * Validates on submit, creates the account, then sends the user to /login.
 * Unlike Login this does not populate AuthContext — the signup response is not
 * treated as a session, so a new user signs in explicitly afterwards.
 */

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import TextField from './TextField'
import GoogleButton from './GoogleButton'
import { signup } from '../api/auth'

/** Pragmatic email shape check — the server is the real authority. */
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * @returns {JSX.Element}
 */
export default function Signup() {
  const navigate = useNavigate()
  const [values, setValues] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ loading: false, error: '' })

  /**
   * Checks every field and collects all failures at once, so the user sees the
   * full list rather than fixing one error at a time.
   *
   * @param {{ fullName: string, email: string, password: string, confirmPassword: string }} fields
   * @returns {Record<string, string>} Field id → error message; empty if valid.
   */
  const validate = ({ fullName, email, password, confirmPassword }) => {
    const next = {}
    if (!fullName.trim()) next.fullName = 'Full name is required.'
    else if (fullName.trim().length < 2)
      next.fullName = 'Full name must be at least 2 characters.'

    if (!email.trim()) next.email = 'Email is required.'
    else if (!EMAIL_REGEX.test(email.trim()))
      next.email = 'Enter a valid email address.'

    if (!password) next.password = 'Password is required.'
    else if (password.length < 8)
      next.password = 'Password must be at least 8 characters.'

    if (!confirmPassword) next.confirmPassword = 'Please confirm your password.'
    else if (confirmPassword !== password)
      next.confirmPassword = 'Passwords do not match.'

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
   * Validates, creates the account, and redirects to /login on success.
   * `confirmPassword` is checked here but never sent to the API.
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
      await signup({name: values.fullName.trim(),email: values.email.trim(),password: values.password,})
      navigate('/login')
    } catch (err) {
      setStatus({ loading: false, error: err.message })
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join VESTRA and discover premium essentials"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <TextField
          id="fullName"
          label="Full Name"
          type="text"
          autoComplete="name"
          value={values.fullName}
          onChange={handleChange}
          error={errors.fullName}
        />
        <TextField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
        />
        <TextField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />
        <TextField
          id="confirmPassword"
          label="Confirm Password"
          type="password"
          autoComplete="new-password"
          value={values.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
        />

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
          {status.loading ? 'Creating account…' : 'Sign Up'}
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

      <GoogleButton label="Sign up with Google" />

      <p className="mt-8 text-center text-sm font-light text-mist">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-medium text-cream underline-offset-4 transition-colors hover:underline"
        >
          Login
        </Link>
      </p>
    </AuthLayout>
  )
}
