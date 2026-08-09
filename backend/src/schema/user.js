/**
 * Joi schemas for the admin user routes.
 *
 */

import Joi from "joi";
import { USER_ROLES } from "../constants/index.js";
import { idParam } from "./shared/fields.js";
import { paginationSchema } from "./shared/pagination.js";

export const userIdSchema = Joi.object({
  id: idParam("User"),
});

export const getUsersQuerySchema = Joi.object({
  pagination: paginationSchema,
  search: Joi.string().trim().allow("").default(""),
  role: Joi.string().valid("all", USER_ROLES.CUSTOMER, USER_ROLES.ADMIN, "").default("all"),
  isBlocked: Joi.boolean().optional(),
});

export const updateUserSchema = Joi.object({
  isBlocked: Joi.boolean().required().messages({
    "any.required": "Send isBlocked to block or unblock an account",
  }),
});
