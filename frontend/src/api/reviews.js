/**
 * API client endpoints for reviews.
 */
import apiClient from "./axios";
import { PAGE_LIMIT } from "../config";

export async function fetchReviews({
  pagination = { cursor: 0, limit: PAGE_LIMIT },
  search = "",
  rating,
} = {}) {
  return await apiClient.query("/api/reviews", {
    pagination: {
      cursor: pagination.cursor ?? 0,
      limit: pagination.limit ?? PAGE_LIMIT,
    },
    search,
    ...(rating ? { rating } : {}),
  });
}

export async function createReview(formData) {
  const data = await apiClient.post("/api/reviews", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return data;
}

export async function deleteReview(id) {
  return await apiClient.delete(`/api/reviews/${id}`);
}
