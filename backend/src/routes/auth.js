/**
 * Authentication routes: signup, login, and current-user lookup.
 * Their OpenAPI documentation lives in ../docs/paths/auth.yml.
 */

import express, { Router } from "express";
import path from "node:path";
import {
  signup,
  login,
  me,
  updateProfile,
  googleAuth,
} from "../controllers/authController.js";
import { validate } from "../middleware/validate.js";
import {
  signupSchema,
  loginSchema,
  updateProfileSchema,
} from "../schema/auth.js";
import config from "../config/config.js";

const router = Router();

router.use(
  "/profile",
  express.static(path.join(config.uploads.dir, "profile"), {
    maxAge: "7d",
    setHeaders: (res) => {
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  }),
);

router.post("/signup", validate(signupSchema), signup);

router.post("/login", validate(loginSchema), login);
router.post("/google", googleAuth);


router.get("/me", me);

router.put("/me", validate(updateProfileSchema), updateProfile);

export default router;

