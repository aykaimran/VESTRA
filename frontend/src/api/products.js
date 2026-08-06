/**
 * The only place in the app that talks to the catalogue API.
 * These endpoints are public, so they opt out of the token requirement
 * the axios instance applies by default.
 */

import api, { PUBLIC } from "./axios";
import { PAGE_LIMIT } from "../config";

export async function getProducts({ cursor = 0, limit = PAGE_LIMIT, pagination } = {}) {
  const c = pagination?.cursor ?? cursor;
  const l = pagination?.limit ?? limit;
  const data = await api({
    method: "QUERY",
    url: "/api/products",
    data: {
      pagination: { cursor: c, limit: l },
    },
    ...PUBLIC,
  });
  return data;
}

export async function getProduct(id) {
  const data = await api.get(`/api/products/${id}`, PUBLIC);
  return data.product;
}
