/**
 * Joi validation schema for bulk product import from CSV.
 * Handles structural/type validation so the service focuses purely on business logic.
 */
import Joi from "joi";

export const VALID_SIZES = ["S", "M", "L", "XS", "XL", "XXL"];
const csvArray = () =>
  Joi.alternatives()
    .try(
      Joi.array().items(Joi.string().trim()),
      Joi.string()
        .allow("")
        .custom((val) =>
          val
            ? val
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
            : [],
        ),
    )
    .custom((val) => (Array.isArray(val) ? val : []))
    .default([]);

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
    .allow(null, "")
    .optional()
    .messages({
      "any.only": `Size must be one of: ${VALID_SIZES.join(", ")}`,
    }),

  colour: Joi.string().trim().min(1).required().messages({
    "string.empty": "Colour is required",
    "any.required": "Colour is required",
  }),

  stock: Joi.number().integer().min(0).default(0),

  images: csvArray().required().messages({
    "any.required": "Images list is required",
  }),

  tags: csvArray().optional(),
});
