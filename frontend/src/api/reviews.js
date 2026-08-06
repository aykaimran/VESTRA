/**
 * API client endpoints for reviews.
 */
import api from "./axios";

export async function createReview(formData) {
  const data = await api.post("/api/reviews", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return data;
}

export async function fetchReviews() {
  return await api.get("/api/reviews");
}

export async function deleteReview(id) {
  return await api.delete(`/api/reviews/${id}`);
}
