/**
 * Joi schemas for the auth routes — signup and login.
 * Field names here are the API's camelCase JSON, not the models' capitalised
 * column names; the controllers do that mapping after validation passes.
 */

import Joi from "joi";

import { email } from "./shared/fields.js";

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
