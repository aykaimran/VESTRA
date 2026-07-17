/**
 *
 * The `@swagger` blocks below are the source of truth for the OpenAPI spec —
 * swagger-jsdoc reads them at boot to build the /api-docs page, so update the
 * annotation alongside any change to a route's contract.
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
import { checkoutSchema, orderIdSchema } from "../validation/schemas.js";

const router = Router();

/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: Your order history
 *     description: >
 *       Every order the signed-in customer has placed, newest first, each with
 *       its line items. A customer who has never ordered gets an empty array and
 *       a 200 — having no history is an ordinary answer, not a failure.
 *
 *
 *       Unpaginated and unfiltered by design: the frontend's tabs sort through
 *       the whole list client-side. Prices on the items are what was paid; the
 *       names, sizes and photos are read from the catalogue as it stands now.
 *     tags:
 *       - Orders
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The customer's orders, newest first
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 orders:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/OrderHistoryEntry'
 *       401:
 *         description: Token missing, invalid, or expired
 *       500:
 *         description: Internal server error
 */
router.get("/", requireAuth, getOrders);

/**
 * @swagger
 * /api/orders/last:
 *   get:
 *     summary: The delivery details of your last order
 *     description: >
 *       Returns where the signed-in user's most recent order was sent, so the
 *       checkout can offer to fill the form with it. `order` is null for a
 *       customer who has never ordered — that is a 200, not a 404: having no
 *       previous order is an ordinary answer to the question, not a failure.
 *
 *
 *       Only the address is returned, never the basket or the total. The values
 *       come off the order itself, so they are the details as they were at
 *       purchase time, which a later profile edit does not touch.
 *     tags:
 *       - Orders
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The last order's delivery details, or null if there is no previous order
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 order:
 *                   nullable: true
 *                   allOf:
 *                     - $ref: '#/components/schemas/LastOrderDetails'
 *       401:
 *         description: Token missing, invalid, or expired
 *       500:
 *         description: Internal server error
 */
router.get("/last", requireAuth, getLastOrder);

/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Place an order
 *     description: >
 *       Confirms the cart as an order and saves the delivery details onto the
 *       signed-in user's account. There is no payment step — a new order is
 *       created already `confirmed`.
 *
 *
 *       Send variant ids and quantities only. Prices are not accepted: every one
 *       is re-read from the catalogue, and the total is computed server-side.
 *       Stock is re-checked before anything is written and decremented after, so
 *       an order can fail here even though the cart looked fine in the browser.
 *     tags:
 *       - Orders
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - address
 *               - city
 *               - state
 *               - postalCode
 *               - items
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 255
 *                 description: Who the parcel is addressed to. Also replaces the account's stored name.
 *                 example: John Doe
 *               phone:
 *                 type: string
 *                 maxLength: 50
 *                 example: +92 300 1234567
 *               address:
 *                 type: string
 *                 maxLength: 255
 *                 example: 12 Mall Road
 *               city:
 *                 type: string
 *                 maxLength: 100
 *                 example: Lahore
 *               state:
 *                 type: string
 *                 maxLength: 100
 *                 example: Punjab
 *               postalCode:
 *                 type: string
 *                 maxLength: 20
 *                 example: "54000"
 *               items:
 *                 type: array
 *                 minItems: 1
 *                 description: The cart. One entry per variant — a variant may not appear twice.
 *                 items:
 *                   type: object
 *                   required:
 *                     - variantId
 *                     - quantity
 *                   properties:
 *                     variantId:
 *                       type: integer
 *                       description: ProductVariants.Id — from the product detail endpoint
 *                       example: 1
 *                     quantity:
 *                       type: integer
 *                       minimum: 1
 *                       example: 2
 *     responses:
 *       201:
 *         description: Order confirmed
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Order confirmed
 *                 order:
 *                   $ref: '#/components/schemas/Order'
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         description: >
 *           Token missing, invalid, or expired — or the account it names has
 *           since been deleted.
 *       409:
 *         description: >
 *           The order cannot be filled: an item has been removed from the
 *           catalogue, or too few units are left. The message names the product
 *           and the quantity still available. Nothing is written.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Only 2 left of Ivory Chanderi 2-Piece Unstitched Suit
 *       500:
 *         description: Internal server error
 */
router.post("/", requireAuth, validate(checkoutSchema), createOrder);

/**
 * @swagger
 * /api/orders/{id}:
 *   get:
 *     summary: Get one of your orders
 *     description: >
 *       A single order with its items and the address it was sent to — the same
 *       shape as a row of the history list, fetched on its own so the detail page
 *       survives a refresh or a shared link.
 *
 *
 *       Scoped to the signed-in customer: an order belonging to someone else
 *       answers 404, exactly as an id that does not exist does.
 *     tags:
 *       - Orders
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: The order's Id — not its OrderNo
 *         example: 1
 *     responses:
 *       200:
 *         description: The order
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 order:
 *                   $ref: '#/components/schemas/OrderHistoryEntry'
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         description: Token missing, invalid, or expired
 *       404:
 *         description: You have no order with that id
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Order not found
 *       500:
 *         description: Internal server error
 */
router.get("/:id", requireAuth, validate(orderIdSchema, "params"), getOrderById);

/**
 * @swagger
 * /api/orders/{id}/cancel:
 *   patch:
 *     summary: Cancel an order that has not arrived
 *     description: >
 *       Sets the order to `cancelled` and returns its stock to the catalogue.
 *       Allowed from `pending`, `confirmed`, `processing` and `shipped` — an
 *       order that is `delivered`, `refunded` or already `cancelled` is 409.
 *       There is no payment to reverse, so a cancellation is complete on its own.
 *
 *
 *       Takes no body. Scoped to the signed-in customer, so cancelling someone
 *       else's order answers 404 rather than doing anything.
 *     tags:
 *       - Orders
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: The order's Id — not its OrderNo
 *         example: 1
 *     responses:
 *       200:
 *         description: Order cancelled
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Order cancelled
 *                 order:
 *                   type: object
 *                   properties:
 *                     id: { type: integer, example: 1 }
 *                     orderNo: { type: string, example: ORD-M8K2P1QW-4F7B2C }
 *                     status: { type: string, example: cancelled }
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         description: Token missing, invalid, or expired
 *       404:
 *         description: You have no order with that id
 *       409:
 *         description: >
 *           The order is past the point of cancelling — delivered, refunded, or
 *           cancelled already. Nothing is written.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: A delivered order cannot be cancelled
 *       500:
 *         description: Internal server error
 */
router.patch("/:id/cancel", requireAuth, validate(orderIdSchema, "params"), cancelOrder);

export default router;
