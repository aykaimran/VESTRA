/**
 * The checkout page, at /checkout — delivery details, then confirm.
 * There is no payment step, so Confirm order places the order outright.
 * Reachable only when signed in and holding a non-empty cart.
 */

import { useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { placeOrder, fetchLastOrder } from "../api/orders";
import { formatPrice } from "../utils/format";
import { STORAGE_KEYS } from "../config";
import TextField from "./shared/TextField";

const MAX_LENGTHS = {
  fullName: 255,
  phone: 50,
  address: 255,
  city: 100,
  state: 100,
  postalCode: 20,
};

const EMPTY_VALUES = {
  fullName: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  postalCode: "",
};

const DRAFT_KEY = STORAGE_KEYS.checkoutDraft;

const readDraft = (userId) => {
  try {
    const draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? "null");

    if (!draft || !userId || draft.userId !== userId) return null;
    return draft;
  } catch {
    return null;
  }
};

const writeDraft = (userId, values, offer) => {
  try {
    sessionStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ userId, values, offer }),
    );
  } catch {}
};

const clearDraft = () => {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {}
};

const accountValues = (user) => ({
  fullName: user?.Name ?? "",
  phone: user?.Phone ?? "",
  address: user?.Address ?? "",
  city: user?.City ?? "",
  state: user?.State ?? "",
  postalCode: user?.["Postal Code"] ?? "",
});

const lastOrderValues = (order) => ({
  fullName: order.name ?? "",
  phone: order.phone ?? "",
  address: order.address ?? "",
  city: order.city ?? "",
  state: order.state ?? "",
  postalCode: order.postalCode ?? "",
});

function OrderSummary({ items, subtotal }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl shadow-ink/20 backdrop-blur-sm">
      <h2 className="text-xs font-medium uppercase tracking-wider text-mist/60">
        Order summary
      </h2>

      <ul className="mt-5 space-y-4">
        {items.map((line) => (
          <li
            key={line.variantId}
            className="flex justify-between gap-4 text-sm font-light"
          >
            <span className="min-w-0 text-sand">
              {line.name}
              <span className="text-mist/60"> × {line.quantity}</span>
            </span>
            <span className="shrink-0 tabular-nums text-cream">
              {formatPrice(line.price * line.quantity)}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex items-baseline justify-between border-t border-white/10 pt-4">
        <span className="text-sm font-light text-mist/70">Total</span>
        <span className="text-2xl font-light tabular-nums text-cream">
          {formatPrice(subtotal)}
        </span>
      </div>
    </div>
  );
}

function LastOrderOffer({ order, onUse, onDismiss }) {
  const who = [order.name, order.phone].filter(Boolean).join(" · ");

  return (
    <div className="rounded-2xl border border-cream/20 bg-cream/5 p-6 shadow-lg shadow-cream/5">
      <div className="flex items-start gap-3">
        <div className="rounded-full bg-cream/10 p-2">
          <svg
            className="h-5 w-5 text-cream"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <div className="flex-1">
          <h2 className="text-sm font-medium text-cream">
            Use the details from your last order?
          </h2>
          <p className="mt-1 text-xs font-light text-mist/70">
            Where we sent order{" "}
            <span className="text-cream/80">#{order.orderNo}</span>
          </p>
        </div>
      </div>

      <address className="mt-4 rounded-lg bg-white/5 px-4 py-3 text-sm font-light not-italic leading-relaxed text-sand">
        {who && (
          <>
            {who}
            <br />
          </>
        )}
        {order.address}
        <br />
        {order.city}, {order.state} {order.postalCode}
      </address>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onUse}
          className="rounded-xl bg-cream px-6 py-2.5 text-xs font-medium tracking-wide text-ink transition-all hover:bg-sand hover:shadow-lg hover:shadow-cream/20 active:scale-95"
        >
          Yes, use these
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-xl border border-white/15 px-6 py-2.5 text-xs font-medium tracking-wide text-mist transition-all hover:border-cream/60 hover:text-cream hover:bg-white/5 active:scale-95"
        >
          Enter new details
        </button>
      </div>
    </div>
  );
}

function Confirmation({ order }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
      <div className="rounded-full bg-emerald-500/20 p-6 mb-6">
        <svg
          className="h-16 w-16 text-emerald-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      </div>
      <h1 className="font-sans text-3xl font-light tracking-tight text-cream sm:text-4xl">
        Order confirmed!
      </h1>
      <p className="mt-3 text-sm font-light text-mist/70 max-w-md">
        Thank you for your order. We&rsquo;ll send it to the address you gave
        us.
      </p>

      <dl className="mt-8 w-full max-w-sm rounded-2xl border border-white/10 bg-white/5 p-6 text-sm font-light shadow-xl shadow-ink/20">
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-mist/70">Order number</dt>
          <dd className="font-medium text-cream">#{order.orderNo}</dd>
        </div>
        <div className="flex justify-between gap-4 border-t border-white/10 py-2">
          <dt className="text-mist/70">Total</dt>
          <dd className="text-lg font-medium tabular-nums text-cream">
            {formatPrice(order.total)}
          </dd>
        </div>
      </dl>

      <Link
        to="/"
        className="mt-8 rounded-xl border border-cream/30 bg-transparent px-8 py-3.5 text-sm font-medium tracking-wide text-cream transition-all hover:bg-cream hover:text-ink hover:shadow-lg hover:shadow-cream/10 active:scale-95"
      >
        Continue shopping
      </Link>
    </div>
  );
}

export default function Checkout() {
  const { user } = useAuth();
  const { items, subtotal, clear } = useCart();
  const [draft] = useState(() => readDraft(user?.Id));

  const [values, setValues] = useState(draft?.values ?? EMPTY_VALUES);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ loading: false, error: "" });
  const [order, setOrder] = useState(null);
  const [lastOrder, setLastOrder] = useState(null);
  const [offer, setOffer] = useState(draft?.offer ?? "open");
  const edited = useRef(Boolean(draft));

  const userRef = useRef(user);
  userRef.current = user;

  useEffect(() => {
    let cancelled = false;

    fetchLastOrder().then((found) => {
      if (cancelled) return;
      if (found) setLastOrder(found);
      else if (!edited.current) setValues(accountValues(userRef.current));
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!user?.Id) return;
    writeDraft(user.Id, values, offer);
  }, [user?.Id, values, offer]);

  const handleUseLastOrder = () => {
    setValues(lastOrderValues(lastOrder));
    setErrors({});
    setOffer("used");
  };

  const validate = ({ fullName, address, city, state, postalCode }) => {
    const next = {};
    if (!fullName.trim()) next.fullName = "Full name is required.";
    else if (fullName.trim().length < 2)
      next.fullName = "Full name must be at least 2 characters.";
    if (!address.trim()) next.address = "Address is required.";
    if (!city.trim()) next.city = "City is required.";
    if (!state.trim()) next.state = "State is required.";
    if (!postalCode.trim()) next.postalCode = "Postal code is required.";

    return next;
  };

  const handleChange = (e) => {
    const { id, value } = e.target;
    edited.current = true;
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
      const placed = await placeOrder({
        name: values.fullName.trim(),
        phone: values.phone.trim(),
        address: values.address.trim(),
        city: values.city.trim(),
        state: values.state.trim(),
        postalCode: values.postalCode.trim(),
        items: items.map((line) => ({
          variantId: line.variantId,
          quantity: line.quantity,
        })),
      });
      setOrder(placed);
      clear();
      clearDraft(); //the details are on the order now; keeping them would prefill a stale address
    } catch (err) {
      setStatus({ loading: false, error: err.message });
    }
  };

  if (!user) return <Navigate to="/login" state={{ from: "/cart" }} replace />;
  if (order) {
    return (
      <main className="min-h-screen bg-gradient-to-b from-stone/30 to-ink/90">
        <div className="mx-auto max-w-full px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24 lg:pt-28 pb-12">
          <Confirmation order={order} />
        </div>
      </main>
    );
  }

  if (items.length === 0) return <Navigate to="/cart" replace />;

  return (
    <main className="min-h-screen bg-gradient-to-b from-stone/30 to-ink/90">
      <div className="mx-auto max-w-full px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24 lg:pt-28 pb-12">
        {/* Header */}
        <div className="border-b border-white/10 pb-6 mb-8">
          <h1 className="font-sans text-3xl font-light tracking-tight text-cream sm:text-4xl">
            Checkout
          </h1>
          <p className="mt-1 text-sm font-light text-mist/70">
            Confirm your delivery details. We&rsquo;ll save them to your account
            for next time.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Form Section */}
          <div className="lg:col-span-2 space-y-6">
            {lastOrder && offer === "open" && (
              <LastOrderOffer
                order={lastOrder}
                onUse={handleUseLastOrder}
                onDismiss={() => setOffer("dismissed")}
              />
            )}

            {lastOrder && offer === "used" && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3">
                <svg
                  className="h-4 w-4 text-emerald-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <p className="text-xs font-light text-mist/70">
                  Filled from order{" "}
                  <span className="text-cream/80">#{lastOrder.orderNo}</span>.
                  Change anything below before confirming.
                </p>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl shadow-ink/20">
                <h3 className="text-xs font-medium uppercase tracking-wider text-mist/60 mb-5">
                  Delivery Details
                </h3>

                <TextField
                  id="fullName"
                  label="Full Name"
                  type="text"
                  autoComplete="name"
                  maxLength={MAX_LENGTHS.fullName}
                  value={values.fullName}
                  onChange={handleChange}
                  error={errors.fullName}
                />
                <TextField
                  id="phone"
                  label="Phone (optional)"
                  type="tel"
                  autoComplete="tel"
                  maxLength={MAX_LENGTHS.phone}
                  value={values.phone}
                  onChange={handleChange}
                  error={errors.phone}
                />
                <TextField
                  id="address"
                  label="Address"
                  type="text"
                  autoComplete="street-address"
                  maxLength={MAX_LENGTHS.address}
                  value={values.address}
                  onChange={handleChange}
                  error={errors.address}
                />

                <div className="grid gap-5 sm:grid-cols-2">
                  <TextField
                    id="city"
                    label="City"
                    type="text"
                    autoComplete="address-level2"
                    maxLength={MAX_LENGTHS.city}
                    value={values.city}
                    onChange={handleChange}
                    error={errors.city}
                  />
                  <TextField
                    id="state"
                    label="State"
                    type="text"
                    autoComplete="address-level1"
                    maxLength={MAX_LENGTHS.state}
                    value={values.state}
                    onChange={handleChange}
                    error={errors.state}
                  />
                </div>

                <TextField
                  id="postalCode"
                  label="Postal Code"
                  type="text"
                  autoComplete="postal-code"
                  maxLength={MAX_LENGTHS.postalCode}
                  value={values.postalCode}
                  onChange={handleChange}
                  error={errors.postalCode}
                />
              </div>

              {status.error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm font-light text-red-400"
                >
                  {status.error}
                </p>
              )}

              <button
                type="submit"
                disabled={status.loading}
                className="w-full rounded-xl bg-cream px-6 py-4 text-sm font-medium tracking-wide text-ink transition-all hover:bg-sand hover:shadow-lg hover:shadow-cream/20 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {status.loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg
                      className="animate-spin h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Placing order…
                  </span>
                ) : (
                  "Confirm order"
                )}
              </button>

              <div className="flex items-center justify-center gap-2 text-xs text-mist/40">
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
                <span>No payment taken. You pay on delivery.</span>
              </div>
            </form>
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-28">
              <OrderSummary items={items} subtotal={subtotal} />
              <Link
                to="/cart"
                className="mt-4 block text-center text-xs font-medium text-mist/60 transition-all hover:text-cream hover:scale-105"
              >
                ← Edit cart
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
