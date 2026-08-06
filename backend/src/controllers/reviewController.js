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
import config from "../config/config.js";

const MAX_LIMIT = config.pagination.maxLimit;

const getReviews = async (req, res) => {
  try {
    const pagination = req.body?.pagination || {};
    const cursor = Number(pagination.cursor ?? req.body?.cursor ?? 0);
    const limit = Math.min(
      Math.max(Number(pagination.limit ?? req.body?.limit ?? MAX_LIMIT), 1),
      MAX_LIMIT,
    );
    const search = req.body?.search ?? "";
    const rating = req.body?.rating ?? undefined;
    const { rows, total } = await fetchReviews({
      cursor,
      limit,
      search,
      rating,
    });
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

    const reviewId = await insertReview({
      userId,
      productId,
      orderId,
      rating,
      title,
      description,
      images,
    });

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
