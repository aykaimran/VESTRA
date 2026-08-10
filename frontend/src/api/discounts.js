/**
 * validateDiscount sends the raw cart total and an optional coupon code to the
 * server. All discount math (percentage vs fixed, automatic vs coupon priority)
 * happens on the backend.
 */

import apiClient from "./axios";
import ENDPOINTS from "./endpoints";

export async function validateDiscount({ couponCode = null, items, cartTotal = null }) {
  try {
    const payload = {
      couponCode: couponCode || null,
      items,
    };
    if (cartTotal !== null && cartTotal !== undefined) {
      payload.cartTotal = cartTotal;
    }
    const data = await apiClient.post(ENDPOINTS.discounts.validate.path, payload);
    return data;
  } catch (error) {
    if (error.status === 404) throw error;
    return null;
  }
}

export async function getAutomaticDiscount(cartTotal = null) {
  try {
    const config = { requireAuth: false };
    if (cartTotal !== null && cartTotal !== undefined) {
      config.params = { cartTotal };
    }
    const response = await apiClient.get(ENDPOINTS.discounts.automatic.path, config);
    return response;
  } catch (error) {
    console.error("Failed to fetch automatic discount:", error);
    return { discount: null };
  }
}
