/**
 * API client endpoints for reviews.
 */
import api from "./axios";
import { PAGE_LIMIT } from "../config";

export async function fetchReviews({ cursor = 0, limit = PAGE_LIMIT, search = "", rating, pagination } = {}) {
  const c = pagination?.cursor ?? cursor;
  const l = pagination?.limit ?? limit;
  return await api({
    method: "QUERY",
    url: "/api/reviews",
    data: {
      pagination: { cursor: c, limit: l },
      search,
      ...(rating ? { rating } : {}),
    },
  });
}

export async function createReview(formData) {
  const data = await api.post("/api/reviews", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return data;
}

export async function deleteReview(id) {
  return await api.delete(`/api/reviews/${id}`);
}
