/**
 *
 * The `@swagger` blocks below are the source of truth for the OpenAPI spec —
 * swagger-jsdoc reads them at boot to build the /api-docs page, so update the
 * annotation alongside any change to a route's contract.
 */

import { Router } from "express";
import { getProducts } from "../controllers/productController.js";

const router = Router();

/**
 * @swagger
 * /api/products:
 *   get:
 *     summary: List all products
 *     description: >
 *       Returns the whole catalogue, flattened for display: each product carries
 *       its primary image and the stock summed across its variants. Public — no
 *       token required.
 *     tags:
 *       - Products
 *     responses:
 *       200:
 *         description: The catalogue
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 products:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/ProductCard'
 *       500:
 *         description: Internal server error
 */
router.get("/", getProducts);

export default router;
