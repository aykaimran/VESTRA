import { useState, useEffect, useRef, useCallback } from "react";
import { getAutomaticDiscount } from "../api/discounts";
import { formatPrice } from "../utils/format";
import { IoMdClose } from "react-icons/io";
import { HiOutlineClock } from "react-icons/hi";

function getEndTime(discount) {
  const raw = discount.endAt;
  return raw ? new Date(raw).getTime() : null;
}

function getTimeParts(msLeft) {
  const totalSeconds = Math.max(0, Math.floor(msLeft / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { totalSeconds, days, hours, minutes, seconds };
}

function pad(n) {
  return String(n).padStart(2, "0");
}

/** Compact horizontal time unit */
function TimeUnit({ value, label }) {
  return (
    <span className="inline-flex items-baseline gap-1">
      <span className="font-mono text-sm font-bold tabular-nums text-emerald-50 sm:text-base">
        {pad(value)}
      </span>
      <span className="text-[10px] font-medium uppercase tracking-wider text-emerald-300/60">
        {label}
      </span>
    </span>
  );
}

function Separator() {
  return (
    <span className="font-mono text-sm font-bold text-emerald-400/40 sm:text-base">
      :
    </span>
  );
}

function Countdown({ endTime, onExpire }) {
  const [msLeft, setMsLeft] = useState(() => endTime - Date.now());
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    const remaining = endTime - Date.now();
    setMsLeft(remaining);

    if (remaining <= 0) {
      onExpireRef.current?.();
      return;
    }

    const tick = () => {
      const remaining = endTime - Date.now();
      setMsLeft(remaining);
      if (remaining <= 0) {
        onExpireRef.current?.();
      }
    };

    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endTime]);

  if (msLeft <= 0) return null;

  const { days, hours, minutes, seconds } = getTimeParts(msLeft);
  const showSeconds = msLeft < 24 * 60 * 60 * 1000;

  return (
    <div className="flex items-center gap-1.5 rounded-lg bg-emerald-950/30 px-2.5 py-1 sm:gap-2 sm:px-3">
      <HiOutlineClock className="h-3.5 w-3.5 shrink-0 text-emerald-300 sm:h-4 sm:w-4" />
      <div className="flex items-center gap-0.5 sm:gap-1">
        {days > 0 && (
          <>
            <TimeUnit value={days} label={days === 1 ? "day" : "days"} />
            <Separator />
          </>
        )}
        <TimeUnit value={hours} label="hrs" />
        <Separator />
        <TimeUnit value={minutes} label="min" />
        {showSeconds && (
          <>
            <Separator />
            <TimeUnit value={seconds} label="sec" />
          </>
        )}
      </div>
    </div>
  );
}

export default function DiscountBanner({ onHeightChange }) {
  const [discount, setDiscount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expired, setExpired] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    const dismissedState =
      sessionStorage.getItem("discount_banner_dismissed") === "true";
    console.log("Banner dismissed state:", dismissedState); // ← Add this
    return dismissedState;
  });

  useEffect(() => {
    const fetchDiscount = async () => {
      try {
        const response = await getAutomaticDiscount();
        if (response?.discount) {
          setDiscount(response.discount);
        }
      } catch (error) {
        console.error("Failed to fetch discount:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDiscount();
  }, []);

  useEffect(() => {
    if (onHeightChange) {
      const element = document.querySelector("[data-discount-banner]");
      const isVisible = discount && !dismissed && !expired;
      if (element && isVisible) {
        onHeightChange(element.offsetHeight);
      } else {
        onHeightChange(0);
      }
    }
  }, [discount, dismissed, expired, onHeightChange]);

  const handleDismiss = () => {
    setDismissed(true);
    sessionStorage.setItem("discount_banner_dismissed", "true");
    if (onHeightChange) {
      onHeightChange(0);
    }
  };

  const handleExpire = useCallback(() => {
    setExpired(true);
    if (onHeightChange) {
      onHeightChange(0);
    }
  }, [onHeightChange]);

  if (loading || !discount || dismissed || expired) {
    return null;
  }

  const endTime = getEndTime(discount);

  const discountText =
    discount.valueType === "percentage"
      ? `${discount.value}% off`
      : `${formatPrice(discount.value)} off`;

  const minOrderText = discount.minOrderAmount
    ? `on orders over ${formatPrice(discount.minOrderAmount)}`
    : "on all orders";

  return (
    <div
      className="sticky top-0 z-[9999] bg-gradient-to-r from-emerald-900/90 via-emerald-800/80 to-emerald-900/90 border-b border-emerald-700/30"
      data-discount-banner
    >
      <div className="mx-auto max-w-7xl">
        <div className="flex items-center justify-center gap-2 px-3 py-1.5 sm:gap-4 sm:px-4 sm:py-2">
          {/* Left content */}
          <div className="flex flex-1 items-center justify-center gap-1.5 text-xs text-emerald-100/90 sm:justify-start sm:gap-2 sm:text-sm">
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <svg
                className="h-4 w-4 text-emerald-400 sm:h-5 sm:w-5"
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
              <span className="font-medium text-emerald-300">
                Special Offer:
              </span>
            </span>
            <span className="text-center">
              <span className="font-semibold text-emerald-200">
                {discountText}
              </span>
              <span className="text-emerald-100/70"> {minOrderText}</span>
            </span>
          </div>

          {/* Countdown */}
          {endTime && <Countdown endTime={endTime} onExpire={handleExpire} />}

          {/* Close button */}
          <button
            onClick={handleDismiss}
            className="shrink-0 rounded-full p-0.5 text-emerald-300/40 transition-colors hover:bg-emerald-700/30 hover:text-emerald-200 sm:p-1"
            aria-label="Dismiss discount banner"
          >
            <IoMdClose className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
