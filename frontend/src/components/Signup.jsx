import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import TextField from './TextField'
import GoogleButton from './GoogleButton'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Signup() {
  const [values, setValues] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })
  const [errors, setErrors] = useState({})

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

  const handleChange = (e) => {
    const { id, value } = e.target
    setValues((prev) => ({ ...prev, [id]: value }))
    setErrors((prev) => (prev[id] ? { ...prev, [id]: undefined } : prev))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const next = validate(values)
    setErrors(next)
    if (Object.keys(next).length > 0) return
    // valid — proceed with signup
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

        <button
          type="submit"
          className="w-full rounded-lg bg-cream py-3 text-sm font-medium tracking-wide text-ink transition-colors duration-200 hover:bg-sand"
        >
          Sign Up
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
