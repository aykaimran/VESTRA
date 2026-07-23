/**
 * validateDiscount sends the raw cart total and an optional coupon code to the
 * server. All discount math (percentage vs fixed, automatic vs coupon priority)
 * happens on the backend.
 */

import api from "./axios";

export async function validateDiscount({ couponCode = null, cartTotal }) {
  try {
    const data = await api.post("/api/discounts/validate", {
      couponCode: couponCode || null,
      cartTotal,
    });
    return data.discount ?? null;
  } catch (error) {
    if (error.status === 404) throw error;
    return null;
  }
}

export async function getAutomaticDiscount(cartTotal = 0) {
  try {
    const response = await api.get("/api/discounts/automatic", {
      params: { cartTotal },
      requireAuth: false
    });
    return response;
  } catch (error) {
    console.error("Failed to fetch automatic discount:", error);
    return { discount: null };
  }
}