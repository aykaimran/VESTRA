/**
 * Joi schemas for the auth routes — signup and login.
 * Field names here are the API's camelCase JSON, not the models' capitalised
 * column names; the controllers do that mapping after validation passes.
 */

import Joi from "joi";
import { email } from "./shared/fields.js";

const passwordRules = {
  min: 8,
  max: 72,
  pattern:
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{};:'"\\|,.<>\/?])/,
};

const passwordMessages = {
  "string.min": "Password must be at least {#limit} characters",
  "string.max": "Password cannot exceed {#limit} characters",
  "string.pattern.base":
    "Password must contain at least 1 uppercase, 1 lowercase, 1 number, and 1 special character",
  "string.empty": "Password is required",
  "any.required": "Password is required",
};

const passwordBase = Joi.string()
  .min(passwordRules.min)
  .max(passwordRules.max)
  .pattern(passwordRules.pattern)
  .messages(passwordMessages);

const passwordRequired = passwordBase.required();

const passwordOptional = passwordBase.allow("").allow(null);

export const signupSchema = Joi.object({
  name: Joi.string().trim().min(2).max(255).required().messages({
    "string.min": "Full name must be at least {#limit} characters",
    "string.empty": "Full name is required",
    "any.required": "Full name is required",
  }),
  email,
  password: passwordRequired,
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

export const updateProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(255).messages({
    "string.min": "Full name must be at least {#limit} characters",
    "string.empty": "Full name is required",
  }),
  email: Joi.any().forbidden().messages({
    "any.unknown": "Email cannot be updated",
  }),
  phone: Joi.string().trim().max(50).allow("").allow(null),
  address: Joi.string().trim().max(255).allow("").allow(null),
  city: Joi.string().trim().max(100).allow("").allow(null),
  state: Joi.string().trim().max(100).allow("").allow(null),
  postalCode: Joi.string().trim().max(20).allow("").allow(null),

  currentPassword: Joi.string().when("newPassword", {
    is: Joi.string().min(1).required(),
    then: Joi.string().required().messages({
      "any.required": "Current password is required to set a new password",
    }),
    otherwise: Joi.string().allow("").allow(null),
  }),

  newPassword: passwordOptional,
})
  .custom((value, helpers) => {
    const { newPassword, currentPassword } = value;
    if (newPassword && !currentPassword) {
      return helpers.error("any.custom", {
        message: "Current password is required to set a new password",
      });
    }

    if (currentPassword && !newPassword) {
      return value;
    }

    return value;
  })
  .messages({
    "any.custom": "Current password is required to change password",
  });

export const forgotPasswordSchema = Joi.object({
  email,
});

export const resetPasswordSchema = Joi.object({
  email,
  secret: Joi.string().required().messages({
    "string.empty": "Reset secret is required",
    "any.required": "Reset secret is required",
  }),
  newPassword: passwordRequired,
});
