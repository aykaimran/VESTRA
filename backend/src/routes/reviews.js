import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { createReviewSchema, reviewIdSchema, getReviewsQuerySchema } from "../schema/reviews.js";
import { uploadAny } from "../services/uploadService.js";
import {
  getReviews,
  createReview,
  deleteReview,
} from "../controllers/reviewController.js";

const router = Router();

router.query("/", validate(getReviewsQuerySchema), getReviews);
router.post("/", uploadAny, validate(createReviewSchema), createReview);

router.delete("/:id", validate(reviewIdSchema, "params"), deleteReview);

export default router;
