/**
 * Joi schemas for the admin routes. Field names are the API's camelCase JSON,
 * not the models' capitalised column names; adminController does that mapping
 * after validation passes.
 */

import Joi from "joi";

import { idParam } from "./shared/fields.js";

export const productIdSchema = Joi.object({
  id: idParam("Product"),
});

export const variantIdSchema = Joi.object({
  id: idParam("Variant"),
});

export const orderIdSchema = Joi.object({
  id: idParam("Order"),
});

const name = Joi.string().trim().min(2).max(255).messages({
  "string.min": "Name must be at least {#limit} characters",
  "string.empty": "Name is required",
});

const category = Joi.string().trim().min(2).max(100).messages({
  "string.empty": "Category is required",
});

const price = Joi.number().positive().precision(2).max(99999999).messages({
  "number.base": "Price must be a number",
  "number.positive": "Price must be more than zero",
});

const variant = Joi.object({
  size: Joi.string().trim().max(50).allow("", null).default(null),
  colour: Joi.string().trim().max(50).allow("", null).default(null),
  stock: Joi.number().integer().min(0).default(0).messages({
    "number.min": "Stock cannot be negative",
  }),
});

// Adding a variant to a product that already exists. The same shape as one
// entry of createProductSchema's array: every field is optional, since a
// product sold in one form only has neither a size nor a colour.
export const createVariantSchema = variant;

export const createProductSchema = Joi.object({
  name: name.required(),
  category: category.required(),
  price: price.required(),
  description: Joi.string().trim().max(5000).allow("", null).default(null),
  variants: Joi.array().min(1).items(variant).required().messages({
    "array.min": "Add at least one variant",
    "any.required": "Add at least one variant",
  }),
});

export const updateProductSchema = Joi.object({
  name,
  category,
  price,
  description: Joi.string().trim().max(5000).allow("", null),
})
  .min(1)
  .messages({ "object.min": "Send at least one field to change" });

export const stockSchema = Joi.object({
  delta: Joi.number().integer().invalid(0).messages({
    "number.base": "Stock change must be a number",
    "number.integer": "Stock change must be a whole number",
    "any.invalid": "Stock change cannot be zero",
  }),
  stock: Joi.number().integer().min(0).messages({
    "number.base": "Stock must be a number",
    "number.integer": "Stock must be a whole number",
    "number.min": "Stock cannot be negative",
  }),
})
  .xor("delta", "stock")
  .messages({
    "object.xor": "Send either delta or stock, not both",
    "object.missing": "Send either delta or stock",
  });

export const imageSchema = Joi.object({
  variantId: idParam("Variant"),
  displayOrder: Joi.number().integer().min(0).max(4).required().messages({
    "number.base": "Display order must be a number",
    "number.min": "Display order must be between 0 and 4",
    "number.max": "Display order must be between 0 and 4",
    "any.required": "Display order is required",
  }),
});

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
];

export const STATS_RANGES = ["today", "7d", "30d", "90d", "1y"];

export const statsRangeSchema = Joi.object({
  range: Joi.string()
    .valid(...STATS_RANGES)
    .default("30d")
    .messages({
      "any.only": `Range must be one of: ${STATS_RANGES.join(", ")}`,
    }),
});

export const orderStatusSchema = Joi.object({
  status: Joi.string()
    .valid(...ORDER_STATUSES)
    .required()
    .messages({
      "any.only": `Status must be one of: ${ORDER_STATUSES.join(", ")}`,
      "any.required": "Status is required",
    }),
});
