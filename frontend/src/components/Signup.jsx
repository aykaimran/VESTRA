import { Link } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import TextField from './TextField'
import GoogleButton from './GoogleButton'

export default function Signup() {

  const handleSubmit = (e) => e.preventDefault()

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join VESTRA and discover premium essentials"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <TextField
          id="fullName"
          label="Full Name"
          type="text"
          placeholder="Jane Doe"
          autoComplete="name"
        />
        <TextField
          id="email"
          label="Email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
        />
        <TextField
          id="password"
          label="Password"
          type="password"
          placeholder="••••••••"
          autoComplete="new-password"
        />
        <TextField
          id="confirmPassword"
          label="Confirm Password"
          type="password"
          placeholder="••••••••"
          autoComplete="new-password"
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
