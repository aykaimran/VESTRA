/**
 *
 * The `@swagger` blocks below are the source of truth for the OpenAPI spec —
 * swagger-jsdoc reads them at boot to build the /api-docs page, so update the
 * annotation alongside any change to a route's contract.
 */

import { Router } from "express";
import { getProducts, getProductById } from "../controllers/productController.js";
import { validate } from "../middleware/validate.js";
import { productIdSchema } from "../validation/schemas.js";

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

/**
 * @swagger
 * /api/products/{id}:
 *   get:
 *     summary: Get one product with all of its variants
 *     description: >
 *       Returns a single product for the detail page. Unlike the list endpoint,
 *       variants are kept apart rather than flattened: each carries its own
 *       size, colour, stock and ordered images, so the client can let a customer
 *       pick between them. Also includes the free-form `details` JSON the list
 *       endpoint omits. Public — no token required.
 *     tags:
 *       - Products
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: The product's Id
 *         example: 1
 *     responses:
 *       200:
 *         description: The product
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 product:
 *                   $ref: '#/components/schemas/ProductDetail'
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       404:
 *         description: No product has that id
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Product not found
 *       500:
 *         description: Internal server error
 */
router.get("/:id", validate(productIdSchema, "params"), getProductById);

export default router;
