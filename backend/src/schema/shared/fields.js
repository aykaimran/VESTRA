/**
 * Field-level Joi rules used by more than one schema. A rule that only one
 * schema needs stays in that schema's own file — this is for the genuinely
 * shared ones, so a change to "what counts as a valid email" lands in one place.
 */

import Joi from "joi";

export const email = Joi.string()
  .trim()
  .lowercase()
  .email({ tlds: false })
  .max(255)
  .required()
  .messages({
    "string.email": "Enter a valid email address",
    "string.empty": "Email is required",
    "any.required": "Email is required",
  });

export const idParam = (label) =>
  Joi.number()
    .integer()
    .positive()
    .required()
    .messages({
      "number.base": `${label} id must be a number`,
      "number.integer": `${label} id must be a whole number`,
      "number.positive": `${label} id must be a positive number`,
      "any.required": `${label} id is required`,
    });
