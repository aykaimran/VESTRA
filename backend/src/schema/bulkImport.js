/**
 * Joi validation schema for bulk product import from CSV.
 * Handles structural/type validation so the service focuses purely on business logic.
 */
import Joi from "joi";

export const VALID_SIZES = ["S", "M", "L"];

export const bulkImportRowSchema = Joi.object({
  code: Joi.string()
    .trim()
    .min(2)
    .max(20)
    .uppercase()
    .alphanum()
    .required()
    .messages({
      "string.empty": "Product code is required",
      "string.min": "Code must be at least 2 characters",
      "string.max": "Code must be at most 20 characters",
      "string.alphanum": "Code must be alphanumeric",
      "any.required": "Product code is required",
    }),

  name: Joi.string().trim().max(255).allow("").optional(),
  category: Joi.string().trim().max(100).allow("").optional(),

  price: Joi.number().min(0).allow(null, "").optional().messages({
    "number.min": "Price must be a valid non-negative number",
    "number.base": "Price must be a valid non-negative number",
  }),

  description: Joi.string().trim().allow("").optional(),

  size: Joi.string()
    .trim()
    .uppercase()
    .valid(...VALID_SIZES)
    .required()
    .messages({
      "string.empty": "Size is required (must be S, M, or L)",
      "any.only": `Size must be one of: ${VALID_SIZES.join(", ")}`,
      "any.required": "Size is required (must be S, M, or L)",
    }),

  colour: Joi.string().trim().min(1).required().messages({
    "string.empty": "Colour is required",
    "any.required": "Colour is required",
  }),

  stock: Joi.number().integer().min(0).default(0),

  images: Joi.array().items(Joi.string().trim()).min(1).required().messages({
    "array.min": "At least 1 image is required",
    "any.required": "At least 1 image is required",
  }),

  tags: Joi.array().items(Joi.string().trim()).default([]),
});
