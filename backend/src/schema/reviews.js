import Joi from "joi";
import { idParam } from "./shared/fields.js";
import { paginationSchema } from "./shared/pagination.js";

export const reviewIdSchema = Joi.object({
  id: idParam("Review"),
});

export const getReviewsQuerySchema = Joi.object({
  pagination: paginationSchema,
  search: Joi.string().trim().allow("").default(""),
  rating: Joi.number().integer().min(1).max(5).optional(),
});

export const createReviewSchema = Joi.object({
  productId: Joi.number().integer().positive().required().messages({
    "number.base": "Product ID must be a number",
    "any.required": "Product ID is required",
  }),
  orderId: Joi.number().integer().positive().required().messages({
    "number.base": "Order ID must be a number",
    "any.required": "Order ID is required",
  }),
  rating: Joi.number().integer().min(1).max(5).required().messages({
    "number.base": "Rating must be a number",
    "number.min": "Rating must be at least 1",
    "number.max": "Rating cannot be more than 5",
    "any.required": "Rating is required",
  }),
  title: Joi.string().trim().max(100).allow("").default(""),
  description: Joi.string().trim().max(5000).allow("").default(""),
  images: Joi.any(),
});
