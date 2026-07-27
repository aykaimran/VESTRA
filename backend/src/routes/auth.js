/**
 * Authentication routes: signup, login, and current-user lookup.
 * Their OpenAPI documentation lives in ../docs/paths/auth.yml.
 */

import { Router } from "express";
import {
  signup,
  login,
  me,
  updateProfile,
} from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  signupSchema,
  loginSchema,
  updateProfileSchema,
} from "../schema/auth.js";

const router = Router();

router.post("/signup", validate(signupSchema), signup);

router.post("/login", validate(loginSchema), login);

router.get("/me", requireAuth, me);

router.put("/me", requireAuth, validate(updateProfileSchema), updateProfile);

export default router;
