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
import adminRoutes from "./admin.js";
import swaggerSpec from "../config/swagger.js";

const router = Router();

/**
 * Health check — confirms the service is up without touching the database.
 *
 * @swagger
 * /:
 *   get:
 *     summary: Health check
 *     description: >
 *       Confirms the process is up and serving. Does not touch the database, so
 *       a 200 here does not imply the database is reachable — though the server
 *       only binds the port once it has connected at least once.
 *     tags:
 *       - System
 *     responses:
 *       200:
 *         description: The service is up
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ok
 *                 service:
 *                   type: string
 *                   example: VESTRA auth backend
 */
router.get("/", (req, res) => {
  res.json({ status: "ok", service: "VESTRA auth backend" });
});

router.use("/api-docs", swaggerUI.serve, swaggerUI.setup(swaggerSpec));

router.use("/api/auth", authRoutes);
router.use("/api/products", productRoutes);
router.use("/api/orders", orderRoutes);
router.use("/api/admin", adminRoutes);

router.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

export default router;
