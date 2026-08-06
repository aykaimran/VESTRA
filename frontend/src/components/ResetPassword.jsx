/**
 * Reset password page. Reads the secret and email from URL query params,
 * validates them with the backend, and lets the user set a new password.
 */

import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import AuthLayout from "../layouts/AuthLayout";
import TextField from "./shared/TextField";
import { resetPassword } from "../api/auth";
import { toast } from "react-toastify";
import { BRAND_NAME } from "../config";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const secret = params.get("secret") || "";
  const email = params.get("email") || "";

  const [values, setValues] = useState({
    newPassword: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ loading: false, error: "" });

  const validate = ({ newPassword, confirmPassword }) => {
    const next = {};
    if (!newPassword) next.newPassword = "New password is required.";
    else if (newPassword.length < 8)
      next.newPassword = "Password must be at least 8 characters.";
    if (!confirmPassword)
      next.confirmPassword = "Please confirm your password.";
    else if (newPassword !== confirmPassword)
      next.confirmPassword = "Passwords do not match.";
    return next;
  };

  const handleChange = (e) => {
    const { id, value } = e.target;
    setValues((prev) => ({ ...prev, [id]: value }));
    setErrors((prev) => (prev[id] ? { ...prev, [id]: undefined } : prev));
    setStatus((prev) => (prev.error ? { ...prev, error: "" } : prev));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!secret || !email) {
      setStatus({
        loading: false,
        error: "Invalid or missing reset link parameters.",
      });
      return;
    }

    const next = validate(values);
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setStatus({ loading: true, error: "" });
    try {
      await resetPassword({ email, secret, newPassword: values.newPassword });
      toast.success("Password updated. Please log in.");
      navigate("/login", { replace: true });
    } catch (err) {
      setStatus({ loading: false, error: err.message });
    }
  };

  return (
    <AuthLayout
      title="Reset Password"
      subtitle={`Set a new password for your ${BRAND_NAME} account`}
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4 overflow-hidden"
      >
        <TextField
          id="newPassword"
          label="New Password"
          type="password"
          autoComplete="new-password"
          value={values.newPassword}
          onChange={handleChange}
          error={errors.newPassword}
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
          className="w-full rounded-lg bg-cream py-3 text-sm font-medium tracking-wide text-ink transition-colors duration-200 hover:bg-sand cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
        >
          {status.loading ? "Updating…" : "Reset Password"}
        </button>
      </form>
    </AuthLayout>
  );
}
