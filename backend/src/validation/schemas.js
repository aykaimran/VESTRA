/**
 * Joi schemas for the API — the rulebook the validate() middleware enforces.
 *
 * Field names here are the API's camelCase JSON, not the User model's capitalised
 * column names; authController does that mapping after validation passes.
 *
 * String limits mirror the column widths in models/User.js, so a value that
 * satisfies a schema always fits the database. The minimums mirror the
 * frontend's own checks (components/Signup.jsx) — the two must agree, or a form
 * that looks valid to the user gets rejected by the server.
 */

import Joi from "joi";

const email = Joi.string().trim().lowercase().email({ tlds: false }).max(255).required().messages({
  "string.email": "Enter a valid email address",
  "string.empty": "Email is required",
  "any.required": "Email is required",
});

export const signupSchema = Joi.object({
  name: Joi.string().trim().min(2).max(255).required().messages({
    "string.min": "Full name must be at least {#limit} characters",  //limit is the min number of characters
    "string.empty": "Full name is required",
    "any.required": "Full name is required",
  }),
  email,
  password: Joi.string().min(8).max(72).required().messages({
    "string.min": "Password must be at least {#limit} characters",
    "string.empty": "Password is required",
    "any.required": "Password is required",
  }),

  phone: Joi.string().trim().max(50).allow(""),
  address: Joi.string().trim().max(255).allow(""),
  city: Joi.string().trim().max(100).allow(""),
  state: Joi.string().trim().max(100).allow(""),
  postalCode: Joi.string().trim().max(20).allow(""),
});

export const loginSchema = Joi.object({
  email,
  password: Joi.string().required().messages({
    "string.empty": "Password is required",
    "any.required": "Password is required",
  }),
});

export const productIdSchema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    "number.base": "Product id must be a number",
    "number.integer": "Product id must be a whole number",
    "number.positive": "Product id must be a positive number",
    "any.required": "Product id is required",
  }),
});
