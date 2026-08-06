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
import reviewRoutes from "./reviews.js";
import swaggerSpec from "../config/swagger.js";
import config from "../config/config.js";
import { authParser, authorize } from "../middleware/auth.js";

const router = Router();
const API_PREFIX = config.api.prefix;

router.use(authParser);
router.use(authorize);

router.get("/", (req, res) => {
  res.json({ status: "ok", service: "VESTRA auth backend" });
});

router.use(`${API_PREFIX}/docs`, swaggerUI.serve, swaggerUI.setup(swaggerSpec));

router.use(`${API_PREFIX}/auth`, authRoutes);
router.use(`${API_PREFIX}/products`, productRoutes);
router.use(`${API_PREFIX}/orders`, orderRoutes);
router.use(`${API_PREFIX}/discounts`, discountRoutes);
router.use(`${API_PREFIX}/admin`, adminRoutes);
router.use(`${API_PREFIX}/reviews`, reviewRoutes);

router.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

export default router;
