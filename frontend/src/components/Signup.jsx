/**
 *
 * Validates on submit, creates the account, then sends the user to /login.
 * Unlike Login this does not populate AuthContext — the signup response is not
 * treated as a session, so a new user signs in explicitly afterwards.
 *
 * That redirect is why success is announced with a toast: this form unmounts on
 * its way to /login, so a message rendered here would never be seen. The toast
 * outlives the navigation and explains why the login page appeared.
 */

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import TextField from './TextField'
import GoogleButton from './GoogleButton'
import { signup } from '../api/auth'
import { useToast } from '../context/ToastContext'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Signup() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const [values, setValues] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState({})
  const [status, setStatus] = useState({ loading: false, error: '' })

  const validate = ({ fullName, email, password, confirmPassword }) => {
    const next = {}
    if (!fullName.trim()) next.fullName = 'Full name is required.'
    else if (fullName.trim().length < 2)
      next.fullName = 'Full name must be at least 2 characters.'

    if (!email.trim()) next.email = 'Email is required.'
    else if (!EMAIL_REGEX.test(email.trim()))
      next.email = 'Enter a valid email address.'

if (!password) {
      next.password = 'Password is required.'
    } else {
      const hasMinLength = password.length >= 8
      const hasUpperCase = /[A-Z]/.test(password)
      const hasLowerCase = /[a-z]/.test(password)
      const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};:'"\\|,.<>\/?]/.test(password)
      
      if (!hasMinLength) {
        next.password = 'Password must be at least 8 characters.'
      } else if (!hasUpperCase) {
        next.password = 'Password must contain at least 1 uppercase letter.'
      } else if (!hasLowerCase) {
        next.password = 'Password must contain at least 1 lowercase letter.'
      } else if (!hasSpecialChar) {
        next.password = 'Password must contain at least 1 special character.'
      }
    }

    if (!confirmPassword) next.confirmPassword = 'Please confirm your password.'
    else if (confirmPassword !== password)
      next.confirmPassword = 'Passwords do not match.'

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
      await signup({ name: values.fullName.trim(), email: values.email.trim(), password: values.password, })
      toast('Account created. Sign in to get started.')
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
