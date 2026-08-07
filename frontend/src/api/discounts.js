/**
 * validateDiscount sends the raw cart total and an optional coupon code to the
 * server. All discount math (percentage vs fixed, automatic vs coupon priority)
 * happens on the backend.
 */

import apiClient from "./axios";

export async function validateDiscount({ couponCode = null, items }) {
  try {
    const data = await apiClient.post("/api/discounts/validate", {
      couponCode: couponCode || null,
      items,
    });
    return data;
  } catch (error) {
    if (error.status === 404) throw error;
    return null;
  }
}

export async function getAutomaticDiscount(cartTotal = 0) {
  try {
    const response = await apiClient.get("/api/discounts/automatic", {
      params: { cartTotal },
      requireAuth: false,
    });
    return response;
  } catch (error) {
    console.error("Failed to fetch automatic discount:", error);
    return { discount: null };
  }
}
