/**
 * Joi schemas for the admin category routes. Field names are the API's
 * camelCase JSON, not the table's columns; categoryController does that
 * mapping after validation passes.
 */

import Joi from "joi";
import { idParam } from "./shared/fields.js";
import { paginationSchema } from "./shared/pagination.js";

export const categoryIdSchema = Joi.object({
  id: idParam("Category"),
});

const name = Joi.string().trim().min(2).max(100).messages({
  "string.min": "Name must be at least {#limit} characters",
  "string.max": "Name cannot be longer than {#limit} characters",
  "string.empty": "Name is required",
});

const description = Joi.string().trim().max(5000).allow("", null);

export const createCategorySchema = Joi.object({
  name: name.required(),
  description: description.default(null),
  isVisible: Joi.boolean().default(true),
});

export const updateCategorySchema = Joi.object({
  name,
  description,
  isVisible: Joi.boolean(),
})
  .min(1)
  .messages({ "object.min": "Send at least one field to change" });

export const getCategoriesQuerySchema = Joi.object({
  pagination: paginationSchema,
  search: Joi.string().trim().allow("").default(""),
});
