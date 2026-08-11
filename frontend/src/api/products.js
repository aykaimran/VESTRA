/**
 * The only place in the app that talks to the catalogue API.
 * These endpoints are public, so they opt out of the token requirement
 * the axios instance applies by default.
 */

import apiClient, { PUBLIC } from "./axios";
import { PAGE_LIMIT } from "../config";
import ENDPOINTS, { buildUrl } from "./endpoints";

export async function getProducts({
  pagination = {},
} = {}) {
  const paginationObj = { limit: pagination.limit ?? PAGE_LIMIT };
  if (pagination.cursor !== undefined && pagination.cursor !== null) {
    paginationObj.cursor = pagination.cursor;
  }
  const data = await apiClient.query(
    ENDPOINTS.products.list.path,
    {
      pagination: paginationObj,
    },
    PUBLIC,
  );
  return data;
}

export async function getProduct(id) {
  const url = buildUrl("products", "detail", { id });
  const data = await apiClient.get(url, PUBLIC);
  return data.product;
}

export async function aiSearchProducts(query) {
  const data = await apiClient.post(
    ENDPOINTS.products.aiSearch.path,
    { query },
    PUBLIC,
  );
  return data.products;
}
