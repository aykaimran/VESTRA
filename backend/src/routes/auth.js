/**
 * Authentication routes: signup, login, and current-user lookup.
 * Their OpenAPI documentation lives in ../docs/paths/auth.yml.
 */

import express, { Router } from "express";
import {
  signup,
  login,
  me,
  updateProfile,
  googleAuth,
  forgotPassword,
  resetPassword,
} from "../controllers/authController.js";
import { validate } from "../middleware/validate.js";
import {
  signupSchema,
  loginSchema,
  updateProfileSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../schema/auth.js";

const router = Router();

router.post("/signup", validate(signupSchema), signup);

router.post("/login", validate(loginSchema), login);
router.post("/google", googleAuth);

router.post("/forgot-password", validate(forgotPasswordSchema), forgotPassword);
router.post("/reset-password", validate(resetPasswordSchema), resetPassword);

router.get("/me", me);

router.put("/me", validate(updateProfileSchema), updateProfile);

export default router;
