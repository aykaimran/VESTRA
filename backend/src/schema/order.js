/**
 * Joi schemas for the order routes — placing an order, and addressing one.
 * Field names here are the API's camelCase JSON, not the models' capitalised
 * column names; the controllers do that mapping after validation passes.
 */

import Joi from "joi";
import { idParam } from "./shared/fields.js";
import { paginationSchema } from "./shared/pagination.js";

export const orderIdSchema = Joi.object({
  id: idParam("Order"),
});

export const getOrdersQuerySchema = Joi.object({
  pagination: paginationSchema,
  status: Joi.string().trim().allow("").default(""),
  search: Joi.string().trim().allow("").default(""),
});

export const checkoutSchema = Joi.object({
  name: Joi.string().trim().min(2).max(255).required().messages({
    "string.min": "Full name must be at least {#limit} characters",
    "string.empty": "Full name is required",
    "any.required": "Full name is required",
  }),
  phone: Joi.string().trim().max(50).allow("").default(""),
  address: Joi.string().trim().max(255).required().messages({
    "string.empty": "Address is required",
    "any.required": "Address is required",
  }),
  city: Joi.string().trim().max(100).required().messages({
    "string.empty": "City is required",
    "any.required": "City is required",
  }),
  state: Joi.string().trim().max(100).required().messages({
    "string.empty": "State is required",
    "any.required": "State is required",
  }),
  postalCode: Joi.string().trim().max(20).required().messages({
    "string.empty": "Postal code is required",
    "any.required": "Postal code is required",
  }),
  discountId: Joi.number().integer().positive().allow(null).optional(),
  items: Joi.array()
    .min(1)
    .items(
      Joi.object({
        variantId: Joi.number().integer().positive().required(),
        quantity: Joi.number().integer().min(1).required(),
      }),
    )
    .unique((a, b) => a.variantId === b.variantId)
    .required()
    .messages({
      "array.min": "Your cart is empty",
      "array.unique": "The same item appears twice in your cart",
      "any.required": "Your cart is empty",
    }),
});
