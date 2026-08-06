/**
 * The only place in the app that talks to the orders API.
 * Every endpoint here is protected, which is the axios instance's default,
 * so each call simply sends the JWT the instance attaches.
 */

import api from "./axios";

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
  const data = await api.post("/api/orders", {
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

export async function fetchOrders() {
  const data = await api({ method: "QUERY", url: "/api/orders", data: {} });
  return data.orders ?? data.data ?? [];
}

export async function fetchOrder(id) {
  const data = await api.get(`/api/orders/${id}`);
  return data.order;
}

export async function cancelOrder(id) {
  const data = await api.patch(`/api/orders/${id}/cancel`);
  return data.order;
}

export async function fetchLastOrder() {
  try {
    const data = await api.get("/api/orders/last");
    return data.order ?? null;
  } catch {
    return null;
  }
}
