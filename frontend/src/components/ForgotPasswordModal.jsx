/**
 * Modal overlay for the "Forgot Password" flow. Collects the user's email
 * and calls the forgot-password API to send a reset link.
 */

import { useState, useEffect } from "react";
import TextField from "./shared/TextField";
import { forgotPassword } from "../api/auth";
import { toast } from "react-toastify";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordModal({ onClose, initialEmail = "" }) {
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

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
      toast.success("Check your email for the reset link.");
      onClose();
    } catch (err) {
      toast.error(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 px-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-2xl border border-white/10 bg-stone/80 p-8 backdrop-blur-sm sm:p-10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 text-mist/60 hover:text-cream transition-colors"
          aria-label="Close modal"
        >
          <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>

        <div className="mb-7 text-center">
          <h2 className="font-display text-2xl font-light tracking-tight text-cream">
            Forgot Password
          </h2>
          <p className="mt-2 text-sm font-light text-mist">
            Enter your email and we&apos;ll send a reset link.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <TextField
            id="forgot-email"
            label="Email"
            type="text"
            autoComplete="email"
            value={email}
            onChange={handleChange}
            error={error}
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-cream py-3 text-sm font-medium tracking-wide text-ink transition-colors duration-200 hover:bg-sand cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Sending…" : "Send Reset Link"}
          </button>
        </form>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full text-center text-sm font-light text-mist transition-colors hover:text-cream cursor-pointer"
        >
          ← Back to Login
        </button>
      </div>
    </div>
  );
}
