/**
 * Joi schemas for the admin discount routes. Field names are the API's
 * camelCase JSON, not the table's snake_case columns; discountController does
 * that mapping after validation passes.
 */

import Joi from "joi";
import { DISCOUNT_TYPES as DT, DISCOUNT_VALUE_TYPES as DVT } from "../constants/index.js";
import { idParam } from "./shared/fields.js";
import { paginationSchema } from "./shared/pagination.js";

export const DISCOUNT_TYPES = Object.values(DT);
export const VALUE_TYPES = Object.values(DVT);

export const discountIdSchema = Joi.object({
  id: idParam("Discount"),
});

export const getDiscountsQuerySchema = Joi.object({
  pagination: paginationSchema,
  search: Joi.string().trim().allow("").default(""),
  type: Joi.string().valid("all", "coupon", "automatic").default("all"),
});

const name = Joi.string().trim().min(2).max(255).messages({
  "string.min": "Name must be at least {#limit} characters",
  "string.empty": "Name is required",
});

const type = Joi.string()
  .valid(...DISCOUNT_TYPES)
  .messages({
    "any.only": `Type must be one of: ${DISCOUNT_TYPES.join(", ")}`,
  });

const valueType = Joi.string()
  .valid(...VALUE_TYPES)
  .messages({
    "any.only": `Value type must be one of: ${VALUE_TYPES.join(", ")}`,
  });

const code = Joi.string()
  .trim()
  .uppercase()
  .pattern(/^[A-Z0-9]+$/)
  .min(3)
  .max(50)
  .messages({
    "string.pattern.base": "Code can only contain letters and numbers",
    "string.min": "Code must be at least {#limit} characters",
  });

const value = Joi.when("valueType", {
  is: "percentage",
  then: Joi.number().greater(0).max(100).precision(2).messages({
    "number.max": "A percentage discount cannot be more than 100%",
    "number.greater": "Value must be more than zero",
  }),
  otherwise: Joi.number().greater(0).max(99999999).precision(2).messages({
    "number.greater": "Value must be more than zero",
  }),
});

const minOrderAmount = Joi.number()
  .min(0)
  .max(99999999)
  .precision(2)
  .allow(null)
  .messages({ "number.min": "Minimum order amount cannot be negative" });

const usageLimit = Joi.number().integer().min(1).allow(null).messages({
  "number.min": "Usage limit must be at least 1",
});

const startAt = Joi.date().iso().allow(null);

const endAt = Joi.date().iso().allow(null).min(Joi.ref("startAt")).messages({
  "date.min": "The end date cannot fall before the start date",
});

export const createDiscountSchema = Joi.object({
  name: name.required(),
  description: Joi.string().trim().max(5000).allow("", null).default(null),
  type: type.required(),
  code: Joi.when("type", {
    is: "coupon",
    then: code.required().messages({ "any.required": "A coupon needs a code" }),
    otherwise: Joi.any().strip(),
  }),
  valueType: valueType.required(),
  value: value.required(),
  minOrderAmount: minOrderAmount.default(null),
  usageLimit: usageLimit.default(null),
  startAt: startAt.default(null),
  endAt: endAt.default(null),
  isActive: Joi.boolean().default(true),
});

export const updateDiscountSchema = Joi.object({
  name,
  description: Joi.string().trim().max(5000).allow("", null),
  type,
  code: code.allow(null),
  valueType,
  value,
  minOrderAmount,
  usageLimit,
  startAt,
  endAt,
  isActive: Joi.boolean(),
})
  .min(1)
  .messages({ "object.min": "Send at least one field to change" });

export const validateDiscountSchema = Joi.object({
  couponCode: Joi.string().trim().uppercase().allow(null, "").default(null),
  cartTotal: Joi.number().min(0).optional(),
  items: Joi.array()
    .items(
      Joi.object({
        variantId: Joi.number().integer().positive().required(),
        quantity: Joi.number().integer().positive().required(),
      }),
    )
    .min(1)
    .required()
    .messages({
      "array.min": "Cart items cannot be empty",
      "any.required": "Cart items are required",
    }),
});
