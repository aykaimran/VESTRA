/**
 * Joi schemas for the admin user routes.
 *
 */

import Joi from "joi";

import { idParam } from "./shared/fields.js";

export const userIdSchema = Joi.object({
  id: idParam("User"),
});

export const updateUserSchema = Joi.object({
  isBlocked: Joi.boolean().required().messages({
    "any.required": "Send isBlocked to block or unblock an account",
  }),
});
