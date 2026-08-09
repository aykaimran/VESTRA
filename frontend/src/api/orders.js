/**
 * The only place in the app that talks to the orders API.
 * Every endpoint here is protected, which is the axios instance's default,
 * so each call simply sends the JWT the instance attaches.
 */

import apiClient from "./axios";
import { PAGE_LIMIT } from "../config";
import ENDPOINTS, { buildUrl } from "./endpoints";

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
  const data = await apiClient.post(ENDPOINTS.orders.create.path, {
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

export async function fetchOrders({
  pagination = {},
  status,
  search = "",
} = {}) {
  const paginationObj = { limit: pagination.limit ?? PAGE_LIMIT };
  if (pagination.cursor !== undefined && pagination.cursor !== null) {
    paginationObj.cursor = pagination.cursor;
  }
  const data = await apiClient.query(ENDPOINTS.orders.list.path, {
    pagination: paginationObj,
    search,
    ...(status ? { status } : {}),
  });
  return data;
}

export async function fetchOrder(id) {
  const url = buildUrl("orders", "detail", { id });
  const data = await apiClient.get(url);
  return data.order;
}

export async function cancelOrder(id) {
  const url = buildUrl("orders", "cancel", { id });
  const data = await apiClient.patch(url);
  return data.order;
}

export async function fetchLastOrder() {
  try {
    const data = await apiClient.get(ENDPOINTS.orders.last.path);
    return data.order ?? null;
  } catch {
    return null;
  }
}
