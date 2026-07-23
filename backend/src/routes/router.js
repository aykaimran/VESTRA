/**
 * Every path the API serves, mounted in one place. server.js owns the app and
 * its middleware; this file owns what answers at which URL, including the
 * health check, the docs, and the catch-all 404.
 */

import { Router } from "express";
import swaggerUI from "swagger-ui-express";

import authRoutes from "./auth.js";
import productRoutes from "./products.js";
import orderRoutes from "./orders.js";
import discountRoutes from "./discounts.js";
import adminRoutes from "./admin.js";
import swaggerSpec from "../config/swagger.js";

const router = Router();

router.get("/", (req, res) => {
  res.json({ status: "ok", service: "VESTRA auth backend" });
});

router.use("/api-docs", swaggerUI.serve, swaggerUI.setup(swaggerSpec));

router.use("/api/auth", authRoutes);
router.use("/api/products", productRoutes);
router.use("/api/orders", orderRoutes);
router.use("/api/discounts", discountRoutes);
router.use("/api/admin", adminRoutes);

router.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

export default router;
