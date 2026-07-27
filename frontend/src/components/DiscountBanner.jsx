import { useState, useEffect } from "react";
import { getAutomaticDiscount } from "../api/discounts";
import { formatPrice } from "../utils/format";
import { X } from "lucide-react";

export default function DiscountBanner({ onHeightChange }) {
  const [discount, setDiscount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState(() => {
    return localStorage.getItem("discount_banner_dismissed") === "true";
  });

  useEffect(() => {
    const fetchDiscount = async () => {
      try {
        const response = await getAutomaticDiscount(0);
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
      const isVisible = discount && !dismissed;
      if (element && isVisible) {
        onHeightChange(element.offsetHeight);
      } else {
        onHeightChange(0);
      }
    }
  }, [discount, dismissed, onHeightChange]);

  const handleDismiss = () => {
    setDismissed(true);
    localStorage.setItem("discount_banner_dismissed", "true");
    if (onHeightChange) { //telling parent that banner is gone so readjust the navbar
      onHeightChange(0);
    }
  };

  if (loading || !discount || dismissed) {
    return null;
  }

  const discountText =
    discount.valueType === "percentage"
      ? `${discount.value}% off`
      : `${formatPrice(discount.value)} off`;

  const minOrderText = discount.minOrderAmount
    ? `on orders over ${formatPrice(discount.minOrderAmount)}`
    : "on all orders";

  return (
    <div
      className="fixed inset-x-0 top-0 z-[49] bg-gradient-to-r from-emerald-900/90 via-emerald-800/80 to-emerald-900/90 border-b border-emerald-700/30"
      data-discount-banner
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between py-2.5 gap-4">
          <div className="flex-1 flex items-center justify-center gap-2 text-sm text-emerald-100/90">
            <span className="hidden sm:inline-flex items-center gap-2">
              <svg
                className="h-5 w-5 text-emerald-400"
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
              <span className="text-emerald-100/80"> {minOrderText}</span>
              {/* {discount.description && (
                <span className="hidden sm:inline text-emerald-100/60 ml-2">
                  — {discount.description}
                </span>
              )} */}
            </span>
          </div>
          <button
            onClick={handleDismiss}
            className="shrink-0 rounded-full p-1 text-emerald-300/60 transition-colors hover:bg-emerald-700/30 hover:text-emerald-200"
            aria-label="Dismiss discount banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
