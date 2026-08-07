/**
 * The only place in the app that talks to the orders API.
 * Every endpoint here is protected, which is the axios instance's default,
 * so each call simply sends the JWT the instance attaches.
 */

import apiClient from "./axios";
import { PAGE_LIMIT } from "../config";

export async function placeOrder({
  name,
  phone,
  address,
  city,
  state,
  postalCode,
  items,
  couponCode,
}) {
  const data = await apiClient.post("/api/orders", {
    name,
    phone,
    address,
    city,
    state,
    postalCode,
    items,
    couponCode,
  });
  return data.order;
}

// export async function fetchOrders() {
//   const data = await apiClient.query("/api/orders", {});
//   return data.orders ?? data.data ?? [];
// }
export async function fetchOrders({
  pagination = { cursor: 0, limit: PAGE_LIMIT },
  status,
  search = "",
} = {}) {
  const data = await apiClient.query("/api/orders", {
    pagination: {
      cursor: pagination.cursor ?? 0,
      limit: pagination.limit ?? PAGE_LIMIT,
    },
    search,
    ...(status ? { status } : {}),
  });
  return data;
}

export async function fetchOrder(id) {
  const data = await apiClient.get(`/api/orders/${id}`);
  return data.order;
}

export async function cancelOrder(id) {
  const data = await apiClient.patch(`/api/orders/${id}/cancel`);
  return data.order;
}

export async function fetchLastOrder() {
  try {
    const data = await apiClient.get("/api/orders/last");
    return data.order ?? null;
  } catch {
    return null;
  }
}
