/**
 * Joi schemas for the AI knowledge / semantic-search routes.
 */

import Joi from "joi";

export const aiSearchSchema = Joi.object({
  query: Joi.string().trim().min(1).max(500).required().messages({
    "string.empty": "Search query is required",
    "string.min": "Search query cannot be empty",
    "string.max": "Search query must be at most {#limit} characters",
    "any.required": "Search query is required",
  }),
});
