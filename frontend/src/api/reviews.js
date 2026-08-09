/**
 * API client endpoints for reviews.
 */
import apiClient from "./axios";
import { PAGE_LIMIT } from "../config";
import ENDPOINTS, { buildUrl } from "./endpoints";

export async function fetchReviews({
  pagination = {},
  search = "",
  rating,
} = {}) {
  const paginationObj = { limit: pagination.limit ?? PAGE_LIMIT };
  if (pagination.cursor !== undefined && pagination.cursor !== null) {
    paginationObj.cursor = pagination.cursor;
  }
  const response = await apiClient.query(ENDPOINTS.reviews.list.path, {
    pagination: paginationObj,
    search,
    ...(rating ? { rating } : {}),
  });
  return response;
}

export async function createReview(formData) {
  const data = await apiClient.post(ENDPOINTS.reviews.create.path, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return data;
}

export async function deleteReview(id) {
  const url = buildUrl("reviews", "delete", { id });
  const response = await apiClient.delete(url);
  return response;
}
