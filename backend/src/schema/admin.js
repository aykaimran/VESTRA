/**
 * Joi schemas for the admin routes. Field names are the API's camelCase JSON,
 * not the models' capitalised column names; adminController does that mapping
 * after validation passes.
 */

import Joi from "joi";
import { ORDER_STATUSES, TIME_FILTERS } from "../constants/index.js";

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

const categoryId = Joi.number().integer().positive().messages({
  "number.base": "Category must be chosen",
  "any.required": "Category is required",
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

export const createVariantSchema = variant;

export const code = Joi.string()
  .trim()
  .min(2)
  .max(20)
  .uppercase()
  .alphanum()
  .messages({
    "string.alphanum": "Code must be alphanumeric (letters and numbers only)",
    "string.min": "Code must be at least {#limit} characters",
    "string.max": "Code must be at most {#limit} characters",
    "string.empty": "Code is required",
    "any.required": "Code is required",
  });

export const createProductSchema = Joi.object({
  code: code.required(),
  name: name.required(),
  categoryId: categoryId.required(),
  price: price.required(),
  description: Joi.string().trim().max(5000).allow("", null).default(null),
  details: Joi.object().allow(null).default(null),
  variants: Joi.array().min(1).items(variant).required().messages({
    "array.min": "Add at least one variant",
    "any.required": "Add at least one variant",
  }),
});

export const updateProductSchema = Joi.object({
  code,
  name,
  categoryId,
  price,
  description: Joi.string().trim().max(5000).allow("", null),
  details: Joi.object().allow(null),
  variants: Joi.array().items(
    Joi.object({
      id: Joi.number().integer().positive(),
      size: Joi.string().trim().max(50).allow("", null).default(null),
      colour: Joi.string().trim().max(50).allow("", null).default(null),
      stock: Joi.number().integer().min(0).messages({
        "number.min": "Stock cannot be negative",
      }),
      images: Joi.array().items(
        Joi.object({
          imageUrl: Joi.string().required(),
        }),
      ),
      _destroy: Joi.boolean(),
    }),
  ),
})
  .min(1)
  .messages({ "object.min": "Send at least one field to change" });

export const updateVariantSchema = Joi.object({
  size: Joi.string().trim().max(50).allow("", null),
  colour: Joi.string().trim().max(50).allow("", null),
  stock: Joi.number().integer().min(0),
  images: Joi.array().items(
    Joi.object({
      imageUrl: Joi.string().required(),
    }),
  ),
})
  .min(1)
  .messages({ "object.min": "Send at least one field to change" });

export const imageSchema = Joi.object({
  variantId: idParam("Variant"),
});

export { ORDER_STATUSES } from "../constants/index.js";

export const STATS_RANGES = ["today", "7d", "30d"];

export const statsRangeSchema = Joi.object({
  range: Joi.string()
    .valid(...STATS_RANGES)
    .default("30d")
    .messages({
      "any.only": `Range must be one of: ${STATS_RANGES.join(", ")}`,
    }),
});

export const timeFilterSchema = Joi.object({
  timeFilter: Joi.string()
    .valid(...TIME_FILTERS)
    .required()
    .messages({
      "any.only": `timeFilter must be one of: ${TIME_FILTERS.join(", ")}`,
      "any.required": "timeFilter is required",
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
