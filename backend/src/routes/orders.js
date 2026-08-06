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
import { validate } from "../middleware/validate.js";
import { checkoutSchema, orderIdSchema } from "../schema/order.js";
import { queryRoute } from "../utils/queryMethod.js";

const router = Router();

queryRoute(router, "/", getOrders);

router.get("/last", getLastOrder);

router.post("/", validate(checkoutSchema), createOrder);

router.get("/:id", validate(orderIdSchema, "params"), getOrderById);

router.patch("/:id/cancel", validate(orderIdSchema, "params"), cancelOrder);

export default router;
