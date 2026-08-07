/**
 * The only place in the app that talks to the catalogue API.
 * These endpoints are public, so they opt out of the token requirement
 * the axios instance applies by default.
 */

import apiClient, { PUBLIC } from "./axios";
import { PAGE_LIMIT } from "../config";

export async function getProducts({
  pagination = { cursor: 0, limit: PAGE_LIMIT },
} = {}) {
  const data = await apiClient.query(
    "/api/products",
    {
      pagination: {
        cursor: pagination.cursor ?? 0,
        limit: pagination.limit ?? PAGE_LIMIT,
      },
    },
    PUBLIC,
  );
  return data;
}

export async function getProduct(id) {
  const data = await apiClient.get(`/api/products/${id}`, PUBLIC);
  return data.product;
}
