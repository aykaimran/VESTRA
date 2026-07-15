import { Link } from 'react-router-dom'
import AuthLayout from './AuthLayout'
import TextField from './TextField'
import GoogleButton from './GoogleButton'

export default function Login() {
  // UI only — no submit handling required for now.
  const handleSubmit = (e) => e.preventDefault()

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to your VESTRA account">
      <form onSubmit={handleSubmit} className="space-y-5">
        <TextField
          id="identifier"
          label="Username or Email"
          type="text"
          placeholder="you@example.com"
          autoComplete="username"
        />

        <div>
          <TextField
            id="password"
            label="Password"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
          />
          <div className="mt-2 text-right">
            {/* Forgot password — visible but intentionally disabled */}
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

        <button
          type="submit"
          className="w-full rounded-lg bg-cream py-3 text-sm font-medium tracking-wide text-ink transition-colors duration-200 hover:bg-sand"
        >
          Login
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
