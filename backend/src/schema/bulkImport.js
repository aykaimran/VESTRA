/**
 * Joi validation schema for bulk product import from CSV.
 */
import Joi from "joi";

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
    }),
  name: Joi.string().trim().max(255).allow("").optional(),
  category: Joi.string().trim().max(100).allow("").optional(),
  price: Joi.number().min(0).allow(null, "").optional(),
  description: Joi.string().trim().allow("").optional(),
  size: Joi.string().trim().max(20).allow("").optional(),
  colour: Joi.string().trim().max(50).allow("").optional(),
  stock: Joi.number().integer().min(0).default(0),
  images: Joi.array().items(Joi.string().trim()).default([]),
  tags: Joi.array().items(Joi.string().trim()).default([]),
});
