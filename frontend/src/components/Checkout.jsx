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
import { validateDiscount, getAutomaticDiscount } from "../api/discounts";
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

const ESTIMATED_TAX = 0;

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

const writeDraft = (userId, values) => {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ userId, values }));
  } catch {}
};

const clearDraft = () => {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {}
};

const accountValues = (user) => ({
  fullName: user?.name ?? "",
  phone: user?.phone ?? "",
  address: user?.address ?? "",
  city: user?.city ?? "",
  state: user?.state ?? "",
  postalCode: user?.postalCode ?? "",
});

const lastOrderValues = (order) => ({
  fullName: order.name ?? "",
  phone: order.phone ?? "",
  address: order.address ?? "",
  city: order.city ?? "",
  state: order.state ?? "",
  postalCode: order.postalCode ?? "",
});

function SectionHeading({ step, children }) {
  return (
    <div className="mb-5 flex items-center gap-2.5">
      <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/20 text-[10px] font-medium text-mist/70">
        {step}
      </span>
      <h2 className="text-xs font-medium uppercase tracking-widest text-mist/60">
        {children}
      </h2>
    </div>
  );
}

function LastOrderBanner({ order, onUsePrevious, onUseDifferent }) {
  const who = [order.name, order.phone].filter(Boolean).join(" · ");

  return (
    <div className="mb-6">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl shadow-ink/20">
        <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-300/80">
          Saved from your last order · #{order.orderNo}
        </div>
        {who && <p className="mt-3 text-lg font-medium text-cream">{who}</p>}
        <p className="mt-1.5 text-sm font-light leading-relaxed text-mist/70">
          {order.address}
          <br />
          {order.city}, {order.state} {order.postalCode}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onUsePrevious}
          className="rounded-full border border-white/15 bg-white/5 px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-cream transition-all hover:bg-white/10 hover:border-white/30 active:scale-95 cursor-pointer"
        >
          Ship here
        </button>
        <button
          type="button"
          onClick={onUseDifferent}
          className="rounded-full bg-cream px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink transition-all hover:bg-sand active:scale-95 cursor-pointer"
        >
          Use a different address
        </button>
      </div>
    </div>
  );
}

function ItemsToggle({ items, subtotal, open, onToggle }) {
  const count = items.reduce((sum, line) => sum + line.quantity, 0);

  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left"
    >
      <span className="flex items-center gap-2 text-sm font-light text-sand">
        <svg
          className="h-4 w-4 text-mist/50"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
          />
        </svg>
        {count} item{count === 1 ? "" : "s"}
      </span>
      <span className="flex items-center gap-2 text-sm tabular-nums text-cream">
        {formatPrice(subtotal)}
        <svg
          className={`h-4 w-4 text-mist/50 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </span>
    </button>
  );
}

function OrderSummary({ items, subtotal, discountAmount }) {
  const [itemsOpen, setItemsOpen] = useState(true);
  const discount = discountAmount || 0;
  const total = subtotal + ESTIMATED_TAX - discount;

  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl shadow-ink/20 backdrop-blur-sm">
      <SectionHeading step={2}>Order summary</SectionHeading>

      <ItemsToggle
        items={items}
        subtotal={subtotal}
        open={itemsOpen}
        onToggle={() => setItemsOpen((v) => !v)}
      />

      {itemsOpen && (
        <ul className="mt-3 max-h-56 space-y-3 overflow-y-auto pr-1">
          {items.map((line) => (
            <li key={line.variantId} className="flex items-center gap-3">
              {line.image ? (
                <img
                  src={line.image}
                  alt=""
                  crossOrigin="anonymous"
                  className="h-12 w-12 shrink-0 rounded-lg object-cover"
                />
              ) : (
                <div className="h-12 w-12 shrink-0 rounded-lg bg-white/10" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-sand">
                  {line.name}
                </p>
                <p className="text-xs font-light text-mist/50">
                  {[line.variant, `Qty ${line.quantity}`]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <span className="shrink-0 text-sm tabular-nums text-cream">
                {formatPrice(line.price * line.quantity)}
              </span>
            </li>
          ))}
        </ul>
      )}

      <dl className="mt-5 space-y-2.5 border-t border-white/10 pt-4 text-sm font-light">
        <div className="flex justify-between">
          <dt className="text-mist/60">Payment</dt>
          <dd className="text-mist/80">COD</dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-mist/60">Subtotal</dt>
          <dd className="tabular-nums text-mist/80">{formatPrice(subtotal)}</dd>
        </div>

        <div className="flex justify-between">
          <dt className="text-mist/60">Estimated tax</dt>
          <dd className="tabular-nums text-mist/80">
            {formatPrice(ESTIMATED_TAX)}
          </dd>
        </div>
        {discount > 0 && (
          <div className="flex justify-between">
            <dt className="flex items-center gap-1.5 text-emerald-400">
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
            </dt>
            <dd className="font-medium text-emerald-400">
              −{formatPrice(discount)}
            </dd>
          </div>
        )}
      </dl>

      <div className="mt-4 flex items-baseline justify-between border-t border-white/10 pt-4">
        <div>
          <span className="block text-sm font-light text-mist/70">Total</span>
          <span className="block text-xs font-light text-mist/40">
            Incl. estimated tax
          </span>
        </div>
        <span className="text-2xl font-light tabular-nums text-cream">
          {formatPrice(total)}
        </span>
      </div>

      <div className="mt-5 flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
        <svg
          className="h-4 w-4 text-mist/50"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 16V6a1 1 0 011-1h10a1 1 0 011 1v10m-12 0a2 2 0 104 0m-4 0a2 2 0 004 0m8 0a2 2 0 104 0m-4 0a2 2 0 004 0m-8 0h8m0-10h2.586a1 1 0 01.707.293l2.414 2.414a1 1 0 01.293.707V16"
          />
        </svg>
        <span className="text-xs font-light text-mist/70">
          Arrives in 2–3 working days
        </span>
      </div>
    </div>
  );
}

function CheckIcon({ className }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M5 13l4 4L19 7"
      />
    </svg>
  );
}

function PhoneIcon({ className }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M2.25 6.75c0 8.284 6.716 15 15 15h1.5a1.5 1.5 0 001.5-1.5v-2.207a1.5 1.5 0 00-1.183-1.466l-3.518-.782a1.5 1.5 0 00-1.582.645l-.658 1.055a11.99 11.99 0 01-6.294-6.294l1.055-.658a1.5 1.5 0 00.645-1.582l-.782-3.518A1.5 1.5 0 007.457 3.75H5.25a1.5 1.5 0 00-1.5 1.5v1.5z"
      />
    </svg>
  );
}

function TruckIcon({ className }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-8.66A1.125 1.125 0 0018.485 9H16.5v9m-9 0H9m0-9v9m0-9V6.75A.75.75 0 019.75 6h4.5a.75.75 0 01.75.75V9m-9 0H3.375c-.621 0-1.125.504-1.125 1.125v3.375m9-4.5h6"
      />
    </svg>
  );
}

function CopyIcon({ className }) {
  return (
    <svg
      className={className}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75"
      />
    </svg>
  );
}
function stepState(step, status) {
  const order = ["placed", "confirming", "out_for_delivery", "delivered"];
  const currentIndex = order.indexOf(status ?? "placed");
  const stepIndex = order.indexOf(step);
  if (stepIndex < currentIndex) return "done";
  if (stepIndex === currentIndex) return "current";
  return "upcoming";
}

export function Confirmation({ order }) {
  const [copied, setCopied] = useState(false);
  const firstName =
    order.customerFirstName ?? order.customerName?.split(" ")[0] ?? "there";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`#${order.orderNo}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  const confirmState = stepState("confirming", order.status);
  const deliveryState = stepState("out_for_delivery", order.status);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 py-4 text-center">
      <div className="relative mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/10">
        <div className="absolute inset-0 rounded-full bg-emerald-400/10 blur-xl" />
        <CheckIcon className="relative h-9 w-9 text-emerald-400" />
      </div>

      <h1 className="font-sans text-3xl font-light tracking-tight text-cream sm:text-4xl">
        Order confirmed
      </h1>
      <p className="mt-3 max-w-sm text-sm font-light leading-relaxed text-mist/60">
        Thank you, <span className="font-medium text-mist/90">{firstName}</span>
        . Your order is placed. We&rsquo;ll call you shortly to confirm, then
        deliver to your door.
      </p>

      {/* Order details card */}
      <div className="mt-8 w-full max-w-md rounded-2xl border border-white/10 bg-white/5 text-sm shadow-xl shadow-ink/20">
        <div className="flex items-center justify-between gap-4 px-6 py-4">
          <span className="font-light text-mist/60">Order number</span>
          <div className="flex items-center gap-2">
            <span className="font-medium tabular-nums text-cream">
              #{order.orderNo}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy order number"
              title={copied ? "Copied!" : "Copy order number"}
              className="rounded-md p-1 text-mist/50 transition-all hover:bg-white/10 hover:text-cream cursor-pointer"
            >
              <CopyIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex items-start justify-between gap-4 border-t border-white/10 px-6 py-4">
          <span className="font-light text-mist/60">Delivering to</span>
          <div className="text-right">
            <p className="mt-0.5 font-light text-mist/60">
              {order.deliveryAddress}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-white/10 px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="font-light text-mist/60">Pay on delivery</span>
            <span className="rounded-full border border-sand/30 px-2.5 py-0.5 text-[0.65rem] font-medium uppercase tracking-wider text-sand text-center">
              Cash
            </span>
          </div>
          <span className="text-lg font-medium tabular-nums text-cream">
            {formatPrice(order.total)}
          </span>
        </div>
      </div>

      <div className="mt-6 w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-left">
        <p className="text-xs font-medium uppercase tracking-[0.15em] text-mist/40">
          What happens next
        </p>

        <ol className="mt-5 space-y-5">
          <li className="flex gap-4">
            <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
              <CheckIcon className="h-4 w-4" />
              <span className="absolute top-8 left-1/2 h-5 w-px -translate-x-1/2 bg-white/10" />
            </span>
            <div>
              <p className="text-sm font-medium text-cream">Order placed</p>
              <p className="mt-0.5 text-xs font-light text-mist/50">
                We&rsquo;ve received your order and sent a confirmation.
              </p>
            </div>
          </li>

          <li className="flex gap-4">
            <span
              className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                confirmState === "upcoming"
                  ? "bg-white/5 text-mist/40"
                  : "bg-sand/15 text-sand"
              }`}
            >
              <PhoneIcon className="h-4 w-4" />
              <span className="absolute top-8 left-1/2 h-5 w-px -translate-x-1/2 bg-white/10" />
            </span>
            <div>
              <p className="text-sm font-medium text-cream">
                We&rsquo;ll call to confirm
              </p>
              <p className="mt-0.5 text-xs font-light text-mist/50">
                Our team rings {order.phone} to verify your COD order.
              </p>
            </div>
          </li>

          <li className="flex gap-4">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                deliveryState === "upcoming"
                  ? "bg-white/5 text-mist/40"
                  : "bg-sand/15 text-sand"
              }`}
            >
              <TruckIcon className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-cream">Out for delivery</p>
              <p className="mt-0.5 text-xs font-light text-mist/50">
                Arrives in 2–3 working days.
              </p>
            </div>
          </li>
        </ol>
      </div>

      {/* Actions */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link
          to={`/orders/${order.orderNo}`}
          onClick={(e) => e.preventDefault()}
          className="rounded-xl bg-cream/50 px-8 py-3.5 text-xs font-semibold uppercase tracking-wider text-ink/50 cursor-not-allowed"
          aria-disabled="true"
          tabIndex={-1}
        >
          Track order
        </Link>
        <Link
          to="/"
          className="rounded-xl border border-white/15 bg-transparent px-8 py-3.5 text-xs font-semibold uppercase tracking-wider text-cream transition-all hover:border-cream/40 hover:bg-white/5 active:scale-[0.98] cursor-pointer"
        >
          Continue shopping
        </Link>
      </div>
    </div>
  );
}

function ConfirmOrderModal({ onConfirm, onDismiss, total, itemCount }) {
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
    <div
      onClick={onDismiss}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/80 px-4 backdrop-blur-md"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-order-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md animate-in fade-in zoom-in-95 duration-200 rounded-2xl border border-white/10 bg-gradient-to-b from-stone/95 to-ink/95 p-8 shadow-2xl shadow-ink/50"
      >
        {/* Icon */}
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 mb-6">
          <svg
            className="h-8 w-8 text-emerald-400"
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

        <h2
          id="confirm-order-title"
          className="text-center text-xl font-light text-cream"
        >
          Confirm your order?
        </h2>
        <p className="mt-2 text-center text-sm font-light text-mist/70 leading-relaxed">
          You're about to place an order for{" "}
          <span className="text-cream font-medium">{itemCount}</span> item
          {itemCount !== 1 ? "s" : ""} totaling{" "}
          <span className="text-cream font-medium">{formatPrice(total)}</span>.
          <br />
          <span className="text-mist/50 text-xs">
            You'll pay cash on delivery.
          </span>
        </p>

        <div className="mt-8 flex flex-col-reverse sm:flex-row gap-3">
          <button
            ref={dismissRef}
            type="button"
            onClick={onDismiss}
            className="flex-1 rounded-xl border border-white/15 bg-transparent px-6 py-3 text-sm font-medium text-mist transition-all hover:border-cream/40 hover:text-cream hover:bg-white/5 active:scale-[0.98]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 rounded-xl bg-cream px-6 py-3 text-sm font-medium tracking-wide text-ink transition-all hover:bg-sand hover:shadow-lg hover:shadow-cream/20 active:scale-[0.98]"
          >
            Yes, place order
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Checkout() {
  const { user } = useAuth();
  const { items, subtotal, clear } = useCart();
  const [draft] = useState(() => readDraft(user?.Id));

  const [values, setValues] = useState(() => {
    if (draft?.values) {
      return draft.values;
    }
    return EMPTY_VALUES;
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ loading: false, error: "" });
  const [order, setOrder] = useState(null);
  const [lastOrder, setLastOrder] = useState(null);
  const edited = useRef(Boolean(draft));

  const COUPON_STORAGE_KEY = STORAGE_KEYS.coupon;
  const [discountAmount, setDiscountAmount] = useState(0);
  const [appliedDiscountId, setAppliedDiscountId] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  useEffect(() => {
    let active = true;
    const revalidate = async () => {
      try {
        const saved = localStorage.getItem(COUPON_STORAGE_KEY);
        let storedCouponCode = null;
        if (saved) {
          const parsed = JSON.parse(saved);
          if (
            parsed &&
            (parsed.discount !== undefined || parsed.couponCode !== undefined)
          ) {
            storedCouponCode = parsed.couponCode;
          } else if (parsed) {
            storedCouponCode = parsed.type === "coupon" ? parsed.code : null;
          }
        }

        const res = storedCouponCode
          ? await validateDiscount({
              couponCode: storedCouponCode,
              items: items.map((item) => ({
                variantId: item.variantId,
                quantity: item.quantity,
              })),
              cartTotal: subtotal,
            })
          : await getAutomaticDiscount(subtotal);

        if (active) {
          if (res && res.discount) {
            setDiscountAmount(res.discount.discountAmount || 0);
            setAppliedDiscountId(res.discount.id || null);
            localStorage.setItem(
              COUPON_STORAGE_KEY,
              JSON.stringify({
                discount: res.discount,
                couponCode: res.couponApplied ? res.couponCode : null,
              }),
            );
          } else {
            setDiscountAmount(0);
            setAppliedDiscountId(null);
            localStorage.removeItem(COUPON_STORAGE_KEY);
          }
        }
      } catch (err) {
        console.error("Failed to revalidate discount:", err);
      }
    };

    revalidate();
    return () => {
      active = false;
    };
  }, [subtotal]);

  const userRef = useRef(user);
  userRef.current = user;
  useEffect(() => {
    let cancelled = false;

    if (draft?.values && Object.values(draft.values).some((v) => v !== "")) {
      return;
    }

    fetchLastOrder().then((found) => {
      if (cancelled) return;

      if (found) {
        setLastOrder(found);
      } else {
        const currentValues = values;
        const isEmpty = Object.values(currentValues).every((v) => v === "");
        if (isEmpty) {
          setValues(accountValues(userRef.current));
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleUsePrevious = () => {
    if (lastOrder) {
      setValues(lastOrderValues(lastOrder));
      setErrors({});
    }
  };

  const handleUseDifferent = () => {
    setValues(EMPTY_VALUES);
    setErrors({});
  };

  useEffect(() => {
    if (!user?.Id) return;
    const isEmpty = Object.values(values).every((v) => v === "");
    if (!isEmpty) {
      writeDraft(user.Id, values);
    }
  }, [user?.Id, values]);

  const validate = ({ fullName, phone, address, city, state, postalCode }) => {
    const next = {};
    if (!fullName.trim()) next.fullName = "Full name is required.";
    else if (fullName.trim().length < 2)
      next.fullName = "Full name must be at least 2 characters.";
    if (!phone.trim()) next.phone = "Phone is required.";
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
    setShowConfirmModal(true);
  };

  const handleConfirmOrder = async () => {
    setShowConfirmModal(false);
    setStatus({ loading: true, error: "" });

    try {
      const savedCoupon = localStorage.getItem(COUPON_STORAGE_KEY);
      let couponCode = null;
      if (savedCoupon) {
        const parsed = JSON.parse(savedCoupon);
        couponCode = parsed?.couponCode || null;
      }

      const placed = await placeOrder({
        name: values.fullName.trim(),
        phone: values.phone.trim(),
        address: values.address.trim(),
        city: values.city.trim(),
        state: values.state.trim(),
        postalCode: values.postalCode.trim(),
        couponCode,
        items: items.map((line) => ({
          variantId: line.variantId,
          quantity: line.quantity,
        })),
      });
      setOrder({
        ...placed,
        customerName: values.fullName.trim(),
        deliveryName: values.fullName.trim(),
        deliveryAddress: values.address.trim(),
        phone: values.phone.trim(),
      });
      clear();
      clearDraft();
      localStorage.removeItem(COUPON_STORAGE_KEY);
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
  const total = subtotal + ESTIMATED_TAX - (discountAmount || 0);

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
          {/* Delivery details */}
          <div className="lg:col-span-2">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 shadow-xl shadow-ink/20">
              <SectionHeading step={1}>Deliver to</SectionHeading>

              {lastOrder && (
                <LastOrderBanner
                  order={lastOrder}
                  onUsePrevious={handleUsePrevious}
                  onUseDifferent={handleUseDifferent}
                />
              )}

              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <TextField
                  id="fullName"
                  label="Full Name"
                  type="text"
                  autoComplete="name"
                  maxLength={MAX_LENGTHS.fullName}
                  value={values.fullName}
                  onChange={handleChange}
                  error={errors.fullName}
                  required
                />

                <div>
                  <TextField
                    id="phone"
                    label="Phone"
                    type="tel"
                    autoComplete="tel"
                    maxLength={MAX_LENGTHS.phone}
                    value={values.phone}
                    onChange={handleChange}
                    error={errors.phone}
                    required
                  />
                  <p className="mt-1.5 flex items-center gap-1.5 text-xs font-light text-mist/50">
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
                        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                      />
                    </svg>
                    Our courier will call this number to confirm delivery
                  </p>
                </div>

                <TextField
                  id="address"
                  label="Address"
                  type="text"
                  placeholder="House / flat, street, area"
                  autoComplete="street-address"
                  maxLength={MAX_LENGTHS.address}
                  value={values.address}
                  onChange={handleChange}
                  error={errors.address}
                  required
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
                    required
                  />
                  <TextField
                    id="state"
                    label="State / Province"
                    type="text"
                    autoComplete="address-level1"
                    maxLength={MAX_LENGTHS.state}
                    value={values.state}
                    onChange={handleChange}
                    error={errors.state}
                    required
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
                  required
                />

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
                  className="w-full rounded-xl bg-cream px-6 py-4 text-sm font-medium tracking-wide text-ink transition-all hover:bg-sand hover:shadow-lg hover:shadow-cream/20 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed lg:hidden"
                >
                  {status.loading ? "Placing order…" : "Confirm order"}
                </button>
              </form>
            </div>
          </div>

          {/* Order Summary Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-28">
              <OrderSummary
                items={items}
                subtotal={subtotal}
                discountAmount={discountAmount}
              />

              <button
                type="submit"
                form={undefined}
                onClick={handleSubmit}
                disabled={status.loading}
                className="mt-5 hidden w-full items-center justify-center gap-2 rounded-xl bg-cream px-6 py-4 text-xs font-medium uppercase tracking-widest text-ink transition-all hover:bg-sand hover:shadow-lg hover:shadow-cream/20 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed lg:flex"
              >
                {status.loading ? (
                  "Placing order…"
                ) : (
                  <>
                    Confirm order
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
                  </>
                )}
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
                <span>No payment taken now — you pay on delivery.</span>
              </div>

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
      {showConfirmModal && (
        <ConfirmOrderModal
          total={total}
          itemCount={items.length}
          onConfirm={handleConfirmOrder}
          onDismiss={() => setShowConfirmModal(false)}
        />
      )}
    </main>
  );
}
