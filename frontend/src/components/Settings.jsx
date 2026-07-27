import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { updateProfile } from "../api/auth";
import TextField from "./shared/TextField";
import { toast } from "react-toastify";
import AdminLayout from "../layouts/AdminLayout";

export default function Settings() {
  const { user, isAdmin, updateUser } = useAuth();

  const [values, setValues] = useState({
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    address: user?.address || "",
    city: user?.city || "",
    state: user?.state || "",
    postalCode: user?.postalCode || "",
    currentPassword: "",
    newPassword: "",
  });

  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) {
      setValues({
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        address: user.address || "",
        city: user.city || "",
        state: user.state || "",
        postalCode: user.postalCode || "",
        currentPassword: "",
        newPassword: "",
      });
    }
  }, [user]);

  if (!user) return <Navigate to="/login" replace />;

  const hasUnsavedChanges =
    values.name.trim() !== (user?.name || "") ||
    values.email.trim() !== (user?.email || "") ||
    values.phone.trim() !== (user?.phone || "") ||
    values.address.trim() !== (user?.address || "") ||
    values.city.trim() !== (user?.city || "") ||
    values.state.trim() !== (user?.state || "") ||
    values.postalCode.trim() !== (user?.postalCode || "") ||
    values.currentPassword !== "" ||
    values.newPassword !== "";

  const validatePasswordStrength = (pwd) => {
    if (!pwd) return "";
    const hasMinLength = pwd.length >= 8;
    const hasUpperCase = /[A-Z]/.test(pwd);
    const hasLowerCase = /[a-z]/.test(pwd);
    const hasNumber = /\d/.test(pwd);
    const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};:'"\\|,.<>\/?]/.test(pwd);

    if (!hasMinLength) return "Password must be at least 8 characters.";
    if (!hasUpperCase)
      return "Password must contain at least 1 uppercase letter.";
    if (!hasLowerCase)
      return "Password must contain at least 1 lowercase letter.";
    if (!hasNumber) return "Password must contain at least 1 number.";
    if (!hasSpecialChar)
      return "Password must contain at least 1 special character.";
    return "";
  };

  const validate = () => {
    const next = {};
    if (!values.name.trim()) next.name = "Full name is required.";
    else if (values.name.trim().length < 2)
      next.name = "Full name must be at least 2 characters.";

    if (!values.email.trim()) {
      next.email = "Email is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      next.email = "Enter a valid email address.";
    }

    if (values.newPassword) {
      const pwdError = validatePasswordStrength(values.newPassword);
      if (pwdError) {
        next.newPassword = pwdError;
      }
    }

    return next;
  };

  const handleChange = (e) => {
    const { id, value } = e.target;
    setValues((prev) => ({ ...prev, [id]: value }));

    if (id === "newPassword") {
      const pwdError = validatePasswordStrength(value);
      setErrors((prev) => ({ ...prev, newPassword: pwdError || undefined }));
    } else {
      setErrors((prev) => (prev[id] ? { ...prev, [id]: undefined } : prev));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setBusy(true);
    try {
      const res = await updateProfile({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim() || null,
        address: values.address.trim() || null,
        city: values.city.trim() || null,
        state: values.state.trim() || null,
        postalCode: values.postalCode.trim() || null,
        currentPassword: values.currentPassword || null,
        newPassword: values.newPassword || null,
      });
      updateUser(res.user);
      setValues((prev) => ({
        ...prev,
        currentPassword: "",
        newPassword: "",
      }));
      toast.success(res.message || "Profile updated successfully");
    } catch (err) {
      toast.error(err.message || "Failed to update profile");
    } finally {
      setBusy(false);
    }
  };

  const formContent = (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl shadow-ink/20 backdrop-blur-sm"
    >
      <h2 className="text-sm font-medium uppercase tracking-wider text-mist/60 border-b border-white/10 pb-3 mb-4">
        Personal Information
      </h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id="name"
          label="Full Name"
          value={values.name}
          onChange={handleChange}
          error={errors.name}
          disabled={busy}
        />
        <TextField
          id="email"
          label="Email Address"
          type="email"
          value={values.email}
          onChange={handleChange}
          error={errors.email}
          disabled={busy}
        />
      </div>

      <h2 className="text-sm font-medium uppercase tracking-wider text-mist/60 border-b border-white/10 pb-3 mt-8 mb-4">
        Change Password
      </h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id="currentPassword"
          label="Current Password"
          type="password"
          value={values.currentPassword}
          onChange={handleChange}
          error={errors.currentPassword}
          disabled={busy}
          placeholder="Leave blank to keep current password"
        />
        <TextField
          id="newPassword"
          label="New Password"
          type="password"
          value={values.newPassword}
          onChange={handleChange}
          error={errors.newPassword}
          disabled={busy}
          placeholder="At least 8 characters"
        />
      </div>

      <h2 className="text-sm font-medium uppercase tracking-wider text-mist/60 border-b border-white/10 pb-3 mt-8 mb-4">
        Shipping & Contact Details
      </h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <TextField
            id="address"
            label="Street Address"
            value={values.address}
            onChange={handleChange}
            error={errors.address}
            disabled={busy}
          />
        </div>
        <TextField
          id="phone"
          label="Phone Number"
          value={values.phone}
          onChange={handleChange}
          error={errors.phone}
          disabled={busy}
        />
        <TextField
          id="city"
          label="City"
          value={values.city}
          onChange={handleChange}
          error={errors.city}
          disabled={busy}
        />
        <TextField
          id="state"
          label="State / Province"
          value={values.state}
          onChange={handleChange}
          error={errors.state}
          disabled={busy}
        />
        <TextField
          id="postalCode"
          label="Postal Code"
          value={values.postalCode}
          onChange={handleChange}
          error={errors.postalCode}
          disabled={busy}
        />
      </div>

      <div className="border-t border-white/10 pt-5 mt-6 flex justify-end">
        <button
          type="submit"
          disabled={busy}
          className="rounded-xl bg-cream px-8 py-3 text-sm font-medium tracking-wide text-ink transition-all hover:bg-sand hover:shadow-lg hover:shadow-cream/20 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
        >
          {busy ? "Saving Changes..." : "Save Changes"}
        </button>
      </div>
    </form>
  );

  if (isAdmin) {
    return (
      <AdminLayout
        title="Settings"
        subtitle="Manage your personal profile and account details"
        action={
          hasUnsavedChanges ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 border border-amber-300/20 animate-in fade-in slide-in-from-top-2 duration-200">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
              Unsaved changes
            </span>
          ) : null
        }
      >
        <div className="mt-6 max-w-3xl">{formContent}</div>
      </AdminLayout>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-stone/30 to-ink/90 pt-20 sm:pt-24 pb-12">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-sans text-2xl sm:text-3xl font-light tracking-tight text-cream">
              Account Settings
            </h1>
            <p className="mt-0.5 text-sm font-light text-mist/70">
              View and update your personal information and delivery address.
            </p>
          </div>
          {hasUnsavedChanges && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 border border-amber-300/20 animate-in fade-in slide-in-from-top-2 duration-200">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
              Unsaved changes
            </span>
          )}
        </div>
        {formContent}
      </div>
    </main>
  );
}
