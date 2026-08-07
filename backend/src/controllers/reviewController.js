/**
 * Controller for reviews.
 */
import {
  createReview as insertReview,
  getAllReviews as fetchReviews,
  deleteReview as removeReview,
} from "../services/reviewService.js";
import { handleError } from "../services/errorService.js";
import { buildPage } from "../utils/paginate.js";

const getReviews = async (req, res) => {
  try {
    const { cursor, limit } = req.body.pagination;
    const { search = "", rating } = req.body;
    const { rows, total } = await fetchReviews(cursor, limit, search, rating);
    res.json(buildPage(rows, limit, total));
  } catch (error) {
    return handleError(res, error, "Fetch reviews");
  }
};

const createReview = async (req, res) => {
  try {
    const { productId, orderId, rating, title, description } = req.body;
    const userId = req.user?.id;
    const images = (req.files || []).map((file) => file.filename);

    const reviewId = await insertReview(
      userId,
      productId,
      orderId,
      rating,
      title,
      description,
      images,
    );

    res.status(201).json({
      message: "Review submitted successfully.",
      reviewId,
    });
  } catch (error) {
    return handleError(res, error, "Create review");
  }
};

const deleteReview = async (req, res) => {
  try {
    const { id } = req.params;
    await removeReview(id);
    res.json({ message: "Review deleted successfully." });
  } catch (error) {
    return handleError(res, error, "Delete review");
  }
};

export { getReviews, createReview, deleteReview };
