/**
 * The signup form: validates on submit, creates the account, then sends the
 * user to /login. It does not populate AuthContext — signing in is explicit.
 */

import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../layouts/AuthLayout";
import TextField from "./shared/TextField";
import GoogleButton from "./GoogleButton";
import { toast } from "react-toastify";
import { BRAND_NAME } from "../config";
import { signup, googleAuth } from "../api/auth";
import { useAuth } from "../context/AuthContext";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Signup() {
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ loading: false, error: "" });
  const { login: setAuthUser } = useAuth();

  const validate = ({ fullName, email, password, confirmPassword }) => {
    const next = {};
    if (!fullName.trim()) next.fullName = "Full name is required.";
    else if (fullName.trim().length < 2)
      next.fullName = "Full name must be at least 2 characters.";

    if (!email.trim()) next.email = "Email is required.";
    else if (!EMAIL_REGEX.test(email.trim()))
      next.email = "Enter a valid email address.";

    if (!password) {
      next.password = "Password is required.";
    } else {
      const hasMinLength = password.length >= 8;
      const hasUpperCase = /[A-Z]/.test(password);
      const hasLowerCase = /[a-z]/.test(password);
      const hasNumber = /\d/.test(password);
      const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};:'"\\|,.<>\/?]/.test(
        password,
      );

      if (!hasMinLength) {
        next.password = "Password must be at least 8 characters.";
      } else if (!hasUpperCase) {
        next.password = "Password must contain at least 1 uppercase letter.";
      } else if (!hasLowerCase) {
        next.password = "Password must contain at least 1 lowercase letter.";
      } else if (!hasNumber) {
        next.password = "Password must contain at least 1 number.";
      } else if (!hasSpecialChar) {
        next.password = "Password must contain at least 1 special character.";
      }
    }

    if (!confirmPassword)
      next.confirmPassword = "Please confirm your password.";
    else if (confirmPassword !== password)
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
    const next = validate(values);
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setStatus({ loading: true, error: "" });
    try {
      await signup({
        name: values.fullName.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      toast.success("Account created. Sign in to get started.");
      navigate("/login", {
        state: location.state?.from ? { from: location.state.from } : undefined,
      });
    } catch (err) {
      setStatus({ loading: false, error: err.message });
    }
  };

  const handleGoogleSuccess = async (code) => {
    setStatus({ loading: true, error: "" });
    try {
      const data = await googleAuth({ code });
      setAuthUser(data.user, data.token);
      setStatus({ loading: false, error: "" });
      navigate(data.user?.role === "admin" ? "/admin" : "/", {
        replace: true,
      });
    } catch (err) {
      setStatus({ loading: false, error: err.message });
      toast.error(err.message || "Google sign-up failed");
    }
  };

  const handleGoogleError = (error) => {
    setStatus({
      loading: false,
      error: "Google sign-up failed. Please try again.",
    });
    toast.error("Google sign-up failed");
    console.error("Google signup error:", error);
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle={`Join ${BRAND_NAME} and discover premium essentials`}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-3">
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
          className="w-full rounded-lg bg-cream py-3 text-sm font-medium tracking-wide text-ink transition-colors duration-200 hover:bg-sand cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
        >
          {status.loading ? "Creating account…" : "Sign Up"}
        </button>
      </form>

      <div className="my-3 flex items-center gap-4">
        <span className="h-px flex-1 bg-white/10" />
        <span className="text-xs font-light uppercase tracking-wider text-mist">
          or
        </span>
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <GoogleButton
        label="Sign up with Google"
        onSuccess={handleGoogleSuccess}
        onError={handleGoogleError}
      />

      <p className="mt-4 text-center text-sm font-light text-mist">
        Already have an account?{" "}
        <Link
          to="/login"
          state={location.state}
          className="font-medium text-cream underline-offset-4 transition-colors hover:underline cursor-pointer"
        >
          Login
        </Link>
      </p>
    </AuthLayout>
  );
}
