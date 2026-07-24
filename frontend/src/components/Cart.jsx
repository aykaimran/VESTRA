/**
 * The cart page, at /cart — review items, change quantities, check out.
 * Reads everything from CartContext; the subtotal shown is display only, as the
 * server recomputes prices and stock at checkout.
 */

import { useState, useRef, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { formatPrice } from "../utils/format";
import { validateDiscount } from "../api/discounts";
import CartIcon from "./CartIcon";
import { STORAGE_KEYS } from "../config";

const ESTIMATED_TAX = 0;
const PAYMENT_METHOD = "Cash on delivery";
const COUPON_STORAGE_KEY = STORAGE_KEYS.coupon;

function QuantityStepper({ line, onChange }) {
  const atMax = line.quantity >= line.stock;

  return (
    <div className="inline-flex items-center rounded-full border border-white/15 bg-white/5">
      <button
        type="button"
        onClick={() => onChange(line.quantity - 1)}
        aria-label={`Decrease quantity of ${line.name}`}
        className="flex h-8 w-8 items-center justify-center rounded-full text-sand transition-all hover:text-cream hover:bg-white/10 active:scale-95 cursor-pointer"
      >
        <svg
          className="h-3.5 w-3.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M20 12H4"
          />
        </svg>
      </button>
      <span
        aria-live="polite"
        className="w-8 text-center text-sm font-light tabular-nums text-cream"
      >
        {line.quantity}
      </span>
      <button
        type="button"
        onClick={() => onChange(line.quantity + 1)}
        disabled={atMax}
        aria-label={`Increase quantity of ${line.name}`}
        title={atMax ? `Only ${line.stock} in stock` : undefined}
        className={`flex h-8 w-8 items-center justify-center rounded-full text-sand transition-all hover:text-cream hover:bg-white/10 active:scale-95 ${
          atMax ? "cursor-default opacity-40" : "cursor-pointer"
        }`}
      >
        <svg
          className="h-3.5 w-3.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 4v16m8-8H4"
          />
        </svg>
      </button>
    </div>
  );
}

function CartLine({ line, onChange, onRemove }) {
  return (
    <li className="flex items-center gap-4 border-b border-white/10 px-5 py-4 transition-colors hover:bg-white/5">
      <Link
        to={`/products/${line.productId}`}
        className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-stone/60"
      >
        {line.image ? (
          <img
            src={line.image}
            alt={line.name}
            className="h-full w-full object-cover transition-transform hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-[0.5rem] uppercase tracking-[0.1em] text-mist">
            No image
          </div>
        )}
      </Link>

      <div className="min-w-0 flex-1">
        <Link
          to={`/products/${line.productId}`}
          className="block truncate text-sm font-medium text-cream transition-colors hover:text-sand"
        >
          {line.name}
        </Link>
        <p className="mt-0.5 text-xs font-light text-mist/60">
          {[line.colour, line.size].filter(Boolean).join(" · ")}
        </p>
      </div>

      <div className="shrink-0">
        <QuantityStepper line={line} onChange={onChange} />
      </div>

      <p className="w-24 shrink-0 text-right text-sm font-medium text-cream">
        {formatPrice(line.price)}
      </p>

      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove ${line.name} from cart`}
        className="shrink-0 rounded-full p-1 text-mist/50 transition-all hover:text-red-400 hover:scale-110 cursor-pointer"
      >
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
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
      </button>
    </li>
  );
}

function EmptyCart() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="rounded-full bg-white/5 p-6 mb-4">
        <CartIcon className="h-16 w-16 text-mist/40" />
      </div>
      <h2 className="text-2xl font-light text-cream">Your cart is empty</h2>
      <p className="mt-2 text-sm font-light text-mist/70">
        Looks like you haven't added anything yet.
      </p>
      <Link
        to="/"
        className="mt-6 rounded-xl border border-cream/30 bg-transparent px-8 py-3 text-sm font-medium tracking-wide text-cream transition-all hover:bg-cream hover:text-ink hover:shadow-lg hover:shadow-cream/10 active:scale-95 cursor-pointer"
      >
        Browse the collection
      </Link>
    </div>
  );
}

function ClearCartModal({ count, onDismiss, onConfirm }) {
  const dismissRef = useRef(null);

  useEffect(() => {
    dismissRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDismiss]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/80 px-4 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="clear-cart-title"
        className="relative w-full max-w-md animate-in fade-in zoom-in-95 duration-200 rounded-2xl border border-white/10 bg-gradient-to-b from-stone/95 to-ink/95 p-8 shadow-2xl shadow-ink/50"
      >
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-full p-1.5 text-mist/60 transition-all hover:bg-white/10 hover:text-cream hover:scale-110 cursor-pointer"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-500/10 mb-6">
          <svg
            className="h-8 w-8 text-red-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </div>

        <h2
          id="clear-cart-title"
          className="text-center text-xl font-light text-cream"
        >
          Clear your cart?
        </h2>
        <p className="mt-2 text-center text-sm font-light text-mist/70 leading-relaxed">
          This will remove all {count} items from your cart. This action cannot
          be undone.
        </p>

        <div className="mt-8 flex flex-col-reverse sm:flex-row gap-3">
          <button
            ref={dismissRef}
            type="button"
            onClick={onDismiss}
            className="flex-1 rounded-xl border border-white/15 bg-transparent px-6 py-3 text-sm font-medium text-mist transition-all hover:border-cream/40 hover:text-cream hover:bg-white/5 active:scale-[0.98] cursor-pointer"
          >
            Keep items
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 rounded-xl bg-red-500 px-6 py-3 text-sm font-medium tracking-wide text-white transition-all hover:bg-red-600 hover:shadow-lg hover:shadow-red-500/20 active:scale-[0.98] cursor-pointer"
          >
            Yes, clear all
          </button>
        </div>
      </div>
    </div>
  );
}

function LoginModal({ onDismiss, onLogin, onSignup }) {
  const dismissRef = useRef(null);

  useEffect(() => {
    dismissRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDismiss]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/80 px-4 backdrop-blur-md">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-modal-title"
        className="relative w-full max-w-md animate-in fade-in zoom-in-95 duration-200 rounded-2xl border border-white/10 bg-gradient-to-b from-stone/95 to-ink/95 p-8 shadow-2xl shadow-ink/50"
      >
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close modal"
          className="absolute right-4 top-4 rounded-full p-1.5 text-mist/60 transition-all hover:bg-white/10 hover:text-cream hover:scale-110 cursor-pointer"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-cream/10 mb-6">
          <svg
            className="h-8 w-8 text-cream"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
            />
          </svg>
        </div>

        <h2
          id="login-modal-title"
          className="text-center text-xl font-light text-cream"
        >
          Sign in to checkout
        </h2>
        <p className="mt-2 text-center text-sm font-light text-mist/70 leading-relaxed">
          You need to be signed in to complete your order. Your cart items will
          be saved.
        </p>

        <div className="mt-8 flex flex-col gap-3">
          <button
            type="button"
            onClick={onLogin}
            className="w-full rounded-xl bg-cream px-6 py-3.5 text-sm font-medium tracking-wide text-ink transition-all hover:bg-sand hover:shadow-lg hover:shadow-cream/20 active:scale-[0.98] cursor-pointer"
          >
            Log in
          </button>
          <button
            ref={dismissRef}
            type="button"
            onClick={onSignup}
            className="w-full rounded-xl border border-white/15 bg-transparent px-6 py-3.5 text-sm font-medium text-mist transition-all hover:border-cream/40 hover:text-cream hover:bg-white/5 active:scale-[0.98] cursor-pointer"
          >
            Create an account
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="w-full text-center text-xs font-light text-mist/50 transition-all hover:text-mist/80 py-2 cursor-pointer"
          >
            Continue shopping
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Cart() {
  const { items, setQuantity, removeItem, clear, count, subtotal } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);

  const [couponInput, setCouponInput] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");

  const saveCouponToStorage = (data) => {
    if (data && (data.discount || data.couponCode)) {
      localStorage.setItem(COUPON_STORAGE_KEY, JSON.stringify(data));
    } else {
      localStorage.removeItem(COUPON_STORAGE_KEY);
    }
  };

  const loadCouponFromStorage = () => {
    try {
      const saved = localStorage.getItem(COUPON_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && (parsed.discount !== undefined || parsed.couponCode !== undefined)) {
          return {
            discount: parsed.discount || null,
            couponCode: parsed.couponCode || null
          };
        }
        return {
          discount: parsed,
          couponCode: parsed.type === "coupon" ? parsed.code : null
        };
      }
      return { discount: null, couponCode: null };
    } catch {
      return { discount: null, couponCode: null };
    }
  };

  const [discountData, setDiscountData] = useState(loadCouponFromStorage);
  const appliedDiscount = discountData.discount;
  const appliedCouponCode = discountData.couponCode;

  const discountAmount = appliedDiscount?.discountAmount ?? 0;
  const total = subtotal + ESTIMATED_TAX - discountAmount;

  const discountRef = useRef(discountData);
  discountRef.current = discountData;

  useEffect(() => {
    let active = true;
    if (subtotal <= 0) {
      setDiscountData({ discount: null, couponCode: null });
      return;
    }

    const updateDiscount = async () => {
      const current = discountRef.current;
      try {
        const res = await validateDiscount({
          couponCode: current.couponCode || null,
          cartTotal: subtotal,
        });
        if (active) {
          if (res && res.discount) {
            setDiscountData({
              discount: res.discount,
              couponCode: res.couponApplied ? res.couponCode : null
            });
          } else {
            setDiscountData({ discount: null, couponCode: null });
          }
        }
      } catch {
        if (active) setDiscountData({ discount: null, couponCode: null });
      }
    };

    updateDiscount();
    return () => {
      active = false;
    };
  }, [subtotal]);

  useEffect(() => {
    saveCouponToStorage(discountData);
  }, [discountData]);

  useEffect(() => {
    if (items.length === 0) {
      setDiscountData({ discount: null, couponCode: null });
      setCouponError("");
      localStorage.removeItem(COUPON_STORAGE_KEY);
    }
  }, [items.length]);

  const handleApplyCoupon = useCallback(async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    setCouponLoading(true);
    setCouponError("");

    try {
      const res = await validateDiscount({
        couponCode: code,
        cartTotal: subtotal,
      });
      if (res && res.discount) {
        setDiscountData({
          discount: res.discount,
          couponCode: res.couponApplied ? res.couponCode : null
        });
        setCouponInput("");
      } else {
        setCouponError("This coupon doesn't apply to your current cart.");
      }
    } catch (err) {
      setCouponError(err.message || "Invalid or expired coupon code.");
    } finally {
      setCouponLoading(false);
    }
  }, [couponInput, subtotal]);

  const handleRemoveCoupon = async () => {
    setCouponInput("");
    setCouponError("");
    try {
      const res = await validateDiscount({
        couponCode: null,
        cartTotal: subtotal,
      });
      if (res && res.discount) {
        setDiscountData({
          discount: res.discount,
          couponCode: null
        });
      } else {
        setDiscountData({ discount: null, couponCode: null });
      }
    } catch (err) {
      console.error("Failed to check automatic discount:", err);
      setDiscountData({ discount: null, couponCode: null });
    }
  };

  const handleCouponKeyDown = (e) => {
    if (e.key === "Enter") handleApplyCoupon();
  };

  const handleCheckout = () => {
    if (!user) {
      setShowLoginModal(true);
      return;
    }
    navigate("/checkout");
  };

  const handleClearClick = () => setShowClearModal(true);

  const handleClearConfirm = () => {
    clear();
    setShowClearModal(false);
  };

  const handleLogin = () => {
    setShowLoginModal(false);
    navigate("/login", { state: { from: "/cart" } });
  };

  const handleSignup = () => {
    setShowLoginModal(false);
    navigate("/signup", { state: { from: "/cart" } });
  };

  return (
    <main className="min-h-screen bg-gradient-to-b from-stone/30 to-ink/90">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-14 sm:pt-16 lg:pt-20 pb-8">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 mb-4">
          <div>
            <h1 className="font-sans text-2xl sm:text-3xl font-light tracking-tight text-cream">
              Shopping cart
            </h1>
            {count > 0 && (
              <p className="mt-0.5 text-sm font-light text-mist/70">
                {count} {count === 1 ? "item" : "items"} ·{" "}
                {formatPrice(subtotal)}
              </p>
            )}
          </div>
          <Link
            to="/"
            className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-mist/60 transition-all hover:text-cream cursor-pointer"
          >
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
            Continue shopping
          </Link>
        </div>

        {items.length === 0 ? (
          <EmptyCart />
        ) : (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Cart Items */}
            <div className="lg:col-span-2">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/10 px-5 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-medium uppercase tracking-wider text-mist/50">
                      {count} {count === 1 ? "item" : "items"}
                    </span>
                    <button
                      type="button"
                      onClick={handleClearClick}
                      className="text-xs font-medium text-mist/50 transition-all hover:text-red-400 cursor-pointer"
                    >
                      Clear all
                    </button>
                  </div>
                  <span className="flex items-center gap-1 text-[0.65rem] font-medium uppercase tracking-wider text-mist/40">
                    Scroll
                    <svg
                      className="h-3 w-3"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 14l-7 7m0 0l-7-7m7 7V3"
                      />
                    </svg>
                  </span>
                </div>
                <ul className="max-h-[30rem] overflow-y-auto">
                  {items.map((line) => (
                    <CartLine
                      key={line.variantId}
                      line={line}
                      onChange={(quantity) =>
                        setQuantity(line.variantId, quantity)
                      }
                      onRemove={() => removeItem(line.variantId)}
                    />
                  ))}
                </ul>
              </div>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="sticky top-24 rounded-2xl border border-white/10 bg-white/5 p-5 shadow-xl shadow-ink/20 backdrop-blur-sm">
                <h2 className="text-sm font-medium uppercase tracking-wider text-mist/60 mb-4">
                  Order Summary
                </h2>

                {/* Coupon input */}
                <div className="mb-4">
                  {appliedCouponCode ? (
                    /* ── Coupon Applied badge ── */
                    <div className="flex flex-col gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <svg
                            className="h-4 w-4 shrink-0 text-emerald-400"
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
                          <p className="text-xs font-medium text-emerald-300 truncate">
                            Coupon {appliedCouponCode} active
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleRemoveCoupon}
                          aria-label="Remove coupon"
                          className="ml-2 shrink-0 rounded-full p-1 text-emerald-400/60 transition-all hover:text-red-400 hover:bg-red-400/10 cursor-pointer"
                        >
                          <svg
                            className="h-3.5 w-3.5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </div>
                      {appliedDiscount && appliedDiscount.type === "automatic" && (
                        <p className="text-[10px] font-light text-emerald-400/85 leading-tight">
                          Note: The active {appliedDiscount.name} offers a better discount and is applied instead.
                        </p>
                      )}
                    </div>
                  ) : (
                    /* ── Input row ── */
                    <>
                      <div className="flex gap-2">
                        <input
                          id="coupon-input"
                          type="text"
                          value={couponInput}
                          onChange={(e) => {
                            setCouponInput(e.target.value.toUpperCase());
                            setCouponError("");
                          }}
                          onKeyDown={handleCouponKeyDown}
                          placeholder="Coupon code"
                          disabled={couponLoading}
                          autoComplete="off"
                          spellCheck={false}
                          aria-label="Coupon code"
                          aria-describedby={
                            couponError ? "coupon-error" : undefined
                          }
                          className={`flex-1 rounded-xl border px-3 py-2 text-sm font-light tracking-wider placeholder-mist/40 bg-white/5 text-cream transition-all focus:outline-none ${
                            couponError
                              ? "border-red-500/50 focus:border-red-400"
                              : "border-white/15 focus:border-sand/40"
                          } ${couponLoading ? "opacity-60 cursor-not-allowed" : ""}`}
                        />
                        <button
                          type="button"
                          id="coupon-apply-btn"
                          onClick={handleApplyCoupon}
                          disabled={couponLoading || !couponInput.trim()}
                          className="rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-medium text-sand transition-all hover:border-sand/40 hover:bg-white/10 hover:text-cream active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {couponLoading ? (
                            <svg
                              className="h-4 w-4 animate-spin text-mist"
                              viewBox="0 0 24 24"
                              fill="none"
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
                                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                              />
                            </svg>
                          ) : (
                            "Apply"
                          )}
                        </button>
                      </div>
                      {couponError && (
                        <p
                          id="coupon-error"
                          role="alert"
                          className="mt-1.5 flex items-center gap-1 text-xs font-light text-red-400"
                        >
                          <svg
                            className="h-3.5 w-3.5 shrink-0"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          {couponError}
                        </p>
                      )}
                    </>
                  )}
                </div>

                <div className="space-y-2.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-mist/70">Payment</span>
                    <span className="font-light text-cream">
                      {PAYMENT_METHOD}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-mist/70">Subtotal</span>
                    <span className="font-light text-cream">
                      {formatPrice(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-mist/70">Estimated tax</span>
                    <span className="font-light text-cream">
                      {formatPrice(ESTIMATED_TAX)}
                    </span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="flex items-center gap-1.5 text-emerald-400">
                        <svg
                          className="h-3.5 w-3.5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                          />
                        </svg>
                        Discount
                      </span>
                      <span className="font-medium text-emerald-400">
                        −{formatPrice(discountAmount)}
                      </span>
                    </div>
                  )}
                </div>

                <div className="my-4 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-sm font-medium text-cream">
                      Total
                    </span>
                    <p className="text-xs font-light text-mist/50">
                      Incl. estimated tax
                    </p>
                  </div>
                  <span className="text-xl font-light text-cream">
                    {formatPrice(total)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCheckout}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-cream px-6 py-3 text-sm font-medium tracking-wide text-ink transition-all hover:bg-sand hover:shadow-lg hover:shadow-cream/20 active:scale-[0.98] cursor-pointer"
                >
                  Proceed to Checkout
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
                      d="M17 8l4 4m0 0l-4 4m4-4H3"
                    />
                  </svg>
                </button>

                <div className="mt-4 space-y-1.5 border-t border-white/10 pt-3">
                  <div className="flex items-center gap-2 text-xs text-mist/50">
                    <svg
                      className="h-3.5 w-3.5"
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
                    <span>Secure, encrypted checkout</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-mist/50">
                    <svg
                      className="h-3.5 w-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                      />
                    </svg>
                    <span>7-day easy returns</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-mist/50">
                    <svg
                      className="h-3.5 w-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 16a1 1 0 001 1h1a2 2 0 002-2v-1h6v1a2 2 0 002 2h1a1 1 0 001-1v-3a1 1 0 00-.293-.707L15 8H5.5L3 12v4z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M3 12h13"
                      />
                    </svg>
                    <span>Delivery in 2–3 working days</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Login Modal */}
      {showLoginModal && (
        <LoginModal
          onDismiss={() => setShowLoginModal(false)}
          onLogin={handleLogin}
          onSignup={handleSignup}
        />
      )}

      {showClearModal && (
        <ClearCartModal
          count={count}
          onDismiss={() => setShowClearModal(false)}
          onConfirm={handleClearConfirm}
        />
      )}
    </main>
  );
}
