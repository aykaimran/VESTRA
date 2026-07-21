/**
 * The cart page, at /cart — review items, change quantities, check out.
 * Reads everything from CartContext; the subtotal shown is display only, as the
 * server recomputes prices and stock at checkout.
 */

import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { formatPrice } from "../utils/format";
import CartIcon from "./CartIcon";

function QuantityStepper({ line, onChange }) {
  const atMax = line.quantity >= line.stock;

  return (
    <div className="inline-flex items-center rounded-full border border-white/15 bg-white/5">
      <button
        type="button"
        onClick={() => onChange(line.quantity - 1)}
        aria-label={`Decrease quantity of ${line.name}`}
        className="flex h-9 w-9 items-center justify-center rounded-full text-sand transition-all hover:text-cream hover:bg-white/10 active:scale-95 cursor-pointer"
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
            d="M20 12H4"
          />
        </svg>
      </button>
      <span
        aria-live="polite"
        className="w-10 text-center text-sm font-light tabular-nums text-cream"
      >
        {line.quantity}
      </span>
      <button
        type="button"
        onClick={() => onChange(line.quantity + 1)}
        disabled={atMax}
        aria-label={`Increase quantity of ${line.name}`}
        title={atMax ? `Only ${line.stock} in stock` : undefined}
        className={`flex h-9 w-9 items-center justify-center rounded-full text-sand transition-all hover:text-cream hover:bg-white/10 active:scale-95 ${
          atMax ? "cursor-default opacity-40" : "cursor-pointer"
        }`}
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
            d="M12 4v16m8-8H4"
          />
        </svg>
      </button>
    </div>
  );
}

function CartLine({ line, onChange, onRemove }) {
  return (
    <li className="flex gap-5 border-b border-white/10 py-6 transition-opacity hover:bg-white/5 px-4 -mx-4 rounded-xl cursor-pointer">
      <Link
        to={`/products/${line.productId}`}
        className="h-32 w-24 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-stone/60 shadow-lg shadow-ink/20"
      >
        {line.image ? (
          <img
            src={line.image}
            alt={line.name}
            className="h-full w-full object-cover transition-transform hover:scale-105 cursor-pointer"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-[0.55rem] uppercase tracking-[0.15em] text-mist">
            No image
          </div>
        )}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <Link
          to={`/products/${line.productId}`}
          className="text-base font-light leading-snug text-cream transition-colors hover:text-sand cursor-pointer"
        >
          {line.name}
        </Link>
        <p className="mt-1 text-xs font-light text-mist/70">
          {[line.colour, line.size].filter(Boolean).join(" · ")}
        </p>

        <p className="mt-1.5 text-sm font-medium text-sand">
          {formatPrice(line.price)}
        </p>

        <div className="mt-auto flex items-center gap-4 pt-4">
          <QuantityStepper line={line} onChange={onChange} />
          <button
            type="button"
            onClick={onRemove}
            className="text-xs font-medium text-mist/60 transition-all hover:text-red-400 hover:scale-105 cursor-pointer"
          >
            Remove
          </button>
        </div>
      </div>

      <p className="shrink-0 text-base font-light tabular-nums text-cream">
        {formatPrice(line.price * line.quantity)}
      </p>
    </li>
  );
}

function EmptyCart() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="rounded-full bg-white/5 p-8 mb-6">
        <CartIcon className="h-20 w-20 text-mist/40" />
      </div>
      <h2 className="text-2xl font-light text-cream">Your cart is empty</h2>
      <p className="mt-2 text-sm font-light text-mist/70">
        Looks like you haven't added anything yet.
      </p>
      <Link
        to="/"
        className="mt-8 rounded-xl border border-cream/30 bg-transparent px-8 py-3.5 text-sm font-medium tracking-wide text-cream transition-all hover:bg-cream hover:text-ink hover:shadow-lg hover:shadow-cream/10 active:scale-95 cursor-pointer"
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
        {/* Close Button */}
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

        {/* Icon */}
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

  const handleCheckout = () => {
    if (!user) {
      setShowLoginModal(true);
      return;
    }
    navigate("/checkout");
  };

  const handleClearClick = () => {
    setShowClearModal(true);
  };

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
      <div className="mx-auto max-w-full px-4 sm:px-6 lg:px-8 pt-20 sm:pt-24 lg:pt-28 pb-12">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-6 mb-8">
          <div>
            <h1 className="font-sans text-3xl font-light tracking-tight text-cream sm:text-4xl">
              Shopping Cart
            </h1>
            {count > 0 && (
              <p className="mt-1 text-sm font-light text-mist/70">
                {count} {count === 1 ? "item" : "items"} in your cart
              </p>
            )}
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={handleClearClick}
              className="text-xs font-medium text-mist/60 transition-all hover:text-red-400 hover:scale-105 cursor-pointer"
            >
              Clear all
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <EmptyCart />
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Cart Items */}
            <div className="lg:col-span-2">
              <ul className="space-y-2">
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

            {/* Order Summary */}
            <div className="lg:col-span-1">
              <div className="sticky top-28 rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl shadow-ink/20 backdrop-blur-sm">
                <h2 className="text-sm font-medium uppercase tracking-wider text-mist/60 mb-6">
                  Order Summary
                </h2>

                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-mist/70">Subtotal</span>
                    <span className="font-light text-cream">
                      {formatPrice(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-mist/70">Shipping</span>
                    <span className="font-light text-cream/60">
                      Calculated at checkout
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-mist/70">Tax</span>
                    <span className="font-light text-cream/60">
                      Calculated at checkout
                    </span>
                  </div>
                </div>

                <div className="my-6 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-cream">Total</span>
                  <span className="text-2xl font-light text-cream">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCheckout}
                  className="mt-6 w-full rounded-xl bg-cream px-6 py-3.5 text-sm font-medium tracking-wide text-ink transition-all hover:bg-sand hover:shadow-lg hover:shadow-cream/20 active:scale-[0.98] cursor-pointer"
                >
                  Proceed to Checkout
                </button>

                <div className="mt-4 flex items-center justify-center gap-2 text-xs text-mist/40">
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
                  <span>Secure checkout</span>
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

      {/* Clear Cart Modal */}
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
