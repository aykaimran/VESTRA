/**
 * Public discount routes: discount validation for the cart.
 * No admin guard — any signed-in user can call these.
 * Admin CRUD for discounts remains on /api/admin/discounts.
s */

import { Router } from "express";

import { validateDiscount } from "../controllers/discountController.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { validateDiscountSchema } from "../schema/discount.js";
import { getAutomaticDiscount } from "../controllers/discountController.js";
const router = Router();

router.post(
  "/validate",
  requireAuth,
  validate(validateDiscountSchema),
  validateDiscount,
);

router.get("/automatic", getAutomaticDiscount);

export default router;

