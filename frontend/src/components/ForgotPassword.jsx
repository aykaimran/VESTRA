/**
 * Forgot Password page. User enters email, receives reset link.
 * Shows success state on the same page after email is sent.
 */

import { useState } from "react";
import { Link } from "react-router-dom";
import AuthLayout from "../layouts/AuthLayout";
import TextField from "./shared/TextField";
import { forgotPassword } from "../api/auth";
import { toast } from "react-toastify";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleChange = (e) => {
    setEmail(e.target.value);
    if (error) setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email.trim()) return setError("Email is required.");
    if (!EMAIL_REGEX.test(email.trim()))
      return setError("Enter a valid email address.");

    setLoading(true);
    try {
      await forgotPassword({ email: email.trim() });
      setSent(true);
      toast.success("Check your email for the reset link.");
    } catch (err) {
      toast.error(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthLayout
        title="Check your email"
        subtitle={`We've sent a password reset link to ${email}`}
      >
        <div className="text-center space-y-4 overflow-hidden">
          <div className="flex justify-center">
            <div className="h-16 w-16 rounded-full bg-emerald-400/20 flex items-center justify-center">
              <svg
                className="h-8 w-8 text-emerald-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
            </div>
          </div>

          <p className="text-sm font-light text-mist/70">
            The link will expire in{" "}
            <span className="text-cream font-medium">30 minutes</span>.
          </p>

          <p className="text-sm font-light text-mist/50">
            Didn't receive the email? Check your spam folder or{" "}
            <button
              type="button"
              onClick={() => {
                setSent(false);
                setEmail("");
                setError("");
              }}
              className="text-cream hover:underline underline-offset-2 cursor-pointer"
            >
              try again
            </button>
          </p>

          <div className="pt-4">
            <Link
              to="/login"
              className="inline-block text-sm font-light text-mist transition-colors hover:text-cream"
            >
              ← Back to Login
            </Link>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Forgot Password"
      subtitle="Enter your email and we'll send you a reset link."
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4 overflow-hidden"
      >
        <TextField
          id="forgot-email"
          label="Email"
          type="text"
          autoComplete="email"
          value={email}
          onChange={handleChange}
          error={error}
        />

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-cream py-3 text-sm font-medium tracking-wide text-ink transition-colors duration-200 hover:bg-sand cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Sending…" : "Send Reset Link"}
        </button>
      </form>

      <div className="mt-4 text-center overflow-hidden">
        <Link
          to="/login"
          className="text-sm font-light text-mist transition-colors hover:text-cream"
        >
          ← Back to Login
        </Link>
      </div>
    </AuthLayout>
  );
}
