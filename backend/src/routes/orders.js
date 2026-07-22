/**
 * Order routes: history, last-order details, checkout, detail, and cancel.
 * All require authentication. Their OpenAPI documentation lives in
 * ../docs/paths/orders.yml.
 */

import { Router } from "express";
import {
  createOrder,
  getLastOrder,
  getOrders,
  getOrderById,
  cancelOrder,
} from "../controllers/orderController.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { checkoutSchema, orderIdSchema } from "../schema/order.js";

const router = Router();

router.get("/", requireAuth, getOrders);

router.get("/last", requireAuth, getLastOrder);

router.post("/", requireAuth, validate(checkoutSchema), createOrder);

router.get(
  "/:id",
  requireAuth,
  validate(orderIdSchema, "params"),
  getOrderById,
);

router.patch(
  "/:id/cancel",
  requireAuth,
  validate(orderIdSchema, "params"),
  cancelOrder,
);

export default router;
