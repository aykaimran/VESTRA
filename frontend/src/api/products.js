/**
 * The only place in the app that talks to the catalogue API.
 * These endpoints are public, so they opt out of the token requirement
 * the axios instance applies by default.
 */

import api, { PUBLIC } from "./axios";

export async function getProducts() {
  const data = await api.get("/api/products", PUBLIC);
  return data.products ?? [];
}

export async function getProduct(id) {
  const data = await api.get(`/api/products/${id}`, PUBLIC);
  return data.product;
}
