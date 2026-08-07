/**
 * Joi schemas for the catalogue routes.
 */

import Joi from "joi";
import { idParam } from "./shared/fields.js";
import { paginationSchema } from "./shared/pagination.js";

export const productIdSchema = Joi.object({
  id: idParam("Product"),
});

export const getProductsQuerySchema = Joi.object({
  pagination: paginationSchema,
  search: Joi.string().trim().allow("").default(""),
  category: Joi.string().trim().allow("").default(""),
  stockLevel: Joi.string().valid("all", "ok", "low", "out").default("all"),
});
