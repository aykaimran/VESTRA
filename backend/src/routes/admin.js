/**
 * Admin catalogue routes: stock overview, stock adjustments, image upload.
 * requireAuth + requireAdmin are applied to the whole router below rather than
 * route by route, so a route added later cannot be left unguarded by omission.
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

import { Router } from "express";
import multer from "multer";

import {
  getStockOverview,
  updateVariantStock,
  addVariantImage,
  createProduct,
  addProductVariant,
  updateProduct,
  deleteProduct,
  getOrders,
  updateOrderStatus,
  getStats,
} from "../controllers/adminController.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  productIdSchema,
  variantIdSchema,
  orderIdSchema,
  createProductSchema,
  createVariantSchema,
  updateProductSchema,
  stockSchema,
  imageSchema,
  orderStatusSchema,
  statsRangeSchema,
} from "../schema/admin.js";
import config from "../config/config.js";

const router = Router();

router.use(requireAuth, requireAdmin);

const getUniqueFilename = (dir, originalName) => {
  const ext = path.extname(originalName);
  const name = path.basename(originalName, ext);

  let filename = `${name}${ext}`;
  let counter = 1;
  while (fs.existsSync(path.join(dir, filename))) {
    filename = `${name}${counter}${ext}`;
    counter++;
  }

  return filename;
};

const uploadDir = path.join(config.uploads.dir, "clothes");
fs.mkdirSync(uploadDir, { recursive: true }); //create any missing parent directories, like the uploads root, so multer can write into it

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir), //cb is callback
    filename: (req, file, cb) => {
      const filename = getUniqueFilename(uploadDir, file.originalname);
      cb(null, filename); //it means accept the filename and write it to disk; the first argument is an error, which is null here
    },
  }),
  limits: { fileSize: config.uploads.maxFileSize, files: 1 },
  fileFilter: (req, file, cb) =>
    cb(
      config.uploads.allowedTypes[file.mimetype] //mimetype is the content type of the file, like image/jpeg or image/png; if it is in the allowedTypes object then accept it, otherwise reject it with a 400
        ? null
        : Object.assign(
            new Error("Only JPEG, PNG and SVG images are allowed"),
            { status: 400 },
          ),
      true,
    ),
});

const receiveImage = (req, res, next) =>
  upload.single("image")(req, res, (error) => {
    //the single() method is a middleware that handles a single file upload; it expects the field name to be "image"
    if (!error) return next();

    const tooBig = error.code === "LIMIT_FILE_SIZE";
    const limitMb = Math.round(config.uploads.maxFileSize / (1024 * 1024));

    res.status(tooBig ? 413 : (error.status ?? 400)).json({
      message: tooBig ? `Image must be under ${limitMb} MB` : error.message,
    });
  });

const discardOnFailure = (req, res, next) => {
  res.once("finish", () => {
    if (req.file && res.statusCode >= 400) {
      //if the request failed and a file was uploaded, delete it from disk

      fs.promises.unlink(req.file.path).catch(() => {}); //prevents orphan files
    }
  });
  next();
};

/**
 * @swagger
 * /api/admin/products:
 *   get:
 *     summary: Stock overview of the whole catalogue
 *     description: >
 *       Every product with its variants kept apart, each carrying its own stock
 *       count and images. Unlike the public catalogue endpoint nothing is
 *       flattened or filtered — a variant sitting at zero is precisely what this
 *       screen exists to surface, so it appears like any other.
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The catalogue, per variant
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 products:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/AdminProduct'
 *       401:
 *         description: No or invalid token
 *       403:
 *         $ref: '#/components/responses/AdminOnly'
 *       500:
 *         description: Internal server error
 */
router.get("/products", getStockOverview);

/**
 * @swagger
 * /api/admin/variants/{id}/stock:
 *   patch:
 *     summary: Adjust one variant's stock
 *     description: >
 *       Send `delta` to change the count relative to whatever it is now (`+10`
 *       for a restock, `-2` to write off damage), or `stock` to set an absolute
 *       figure. Exactly one of the two is required.
 *
 *
 *       Prefer `delta`. The row is locked for the length of the transaction, so
 *       a delta applied against a count an order changed a moment ago still
 *       lands on the true figure; an absolute `stock` computed from a page the
 *       admin loaded minutes ago would overwrite that sale. Absolute is for
 *       stocktake corrections, where overwriting is the point.
 *
 *
 *       A `delta` that would take the count below zero is refused with a 409
 *       rather than clamped — silently landing on 0 would look like it worked.
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: The variant's Id
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               delta:
 *                 type: integer
 *                 description: Amount to add; negative to remove. Cannot be zero.
 *                 example: 10
 *               stock:
 *                 type: integer
 *                 minimum: 0
 *                 description: Absolute count to set. Mutually exclusive with delta.
 *                 example: 42
 *     responses:
 *       200:
 *         description: The variant's new stock
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Stock updated
 *                 variant:
 *                   $ref: '#/components/schemas/AdminVariant'
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         description: No or invalid token
 *       403:
 *         $ref: '#/components/responses/AdminOnly'
 *       404:
 *         description: No variant has that id
 *       409:
 *         description: The delta would take stock below zero
 *       500:
 *         description: Internal server error
 */
router.patch(
  "/variants/:id/stock",
  validate(variantIdSchema, "params"),
  validate(stockSchema),
  updateVariantStock,
);

/**
 * @swagger
 * /api/admin/images:
 *   post:
 *     summary: Upload an image for a variant
 *     description: >
 *       Multipart upload. The file is written into the same uploads/clothes
 *       directory the seeded photography lives in, under a generated name, and a
 *       ProductImage row is created pointing at it — so an uploaded image is
 *       served from the identical `/clothes/...` URL as a seeded one.
 *
 *
 *       JPEG, PNG, WebP and SVG only, 5 MB by default (UPLOAD_MAX_BYTES).
 *       `displayOrder` is 0-4 and must be free on that variant: the column has a
 *       CHECK constraint on that range, and two images at the same position
 *       would make "which photo shows first" a matter of row order.
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [image, variantId, displayOrder]
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *               variantId:
 *                 type: integer
 *                 example: 1
 *               displayOrder:
 *                 type: integer
 *                 minimum: 0
 *                 maximum: 4
 *                 example: 0
 *     responses:
 *       201:
 *         description: The stored image
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Image uploaded
 *                 image:
 *                   $ref: '#/components/schemas/AdminImage'
 *       400:
 *         description: No file, or an unsupported file type
 *       401:
 *         description: No or invalid token
 *       403:
 *         $ref: '#/components/responses/AdminOnly'
 *       404:
 *         description: No variant has that id
 *       409:
 *         description: That display position is already taken
 *       413:
 *         description: The file is larger than the upload limit
 *       500:
 *         description: Internal server error
 */
router.post(
  "/images",
  receiveImage,
  discardOnFailure,
  validate(imageSchema),
  addVariantImage,
);

/**
 * @swagger
 * /api/admin/products:
 *   post:
 *     summary: Create a product with its variants
 *     description: >
 *       The product and its variants are written in one transaction — a product
 *       with no variants is unbuyable, so it is never left in that state.
 *       At least one variant is required.
 *
 *
 *       Photos are added afterwards, per variant, through POST /api/admin/images:
 *       a product that has just been created legitimately has none yet.
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, category, price, variants]
 *             properties:
 *               name: { type: string, example: Ivory Chanderi 2-Piece Unstitched Suit }
 *               category: { type: string, example: Unstitched Suits }
 *               price: { type: number, example: 8500 }
 *               description: { type: string, nullable: true }
 *               variants:
 *                 type: array
 *                 minItems: 1
 *                 items:
 *                   type: object
 *                   properties:
 *                     size: { type: string, nullable: true, example: M }
 *                     colour: { type: string, nullable: true, example: Ivory }
 *                     stock: { type: integer, minimum: 0, example: 12 }
 *     responses:
 *       201:
 *         description: The created product
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         description: No or invalid token
 *       403:
 *         $ref: '#/components/responses/AdminOnly'
 *       500:
 *         description: Internal server error
 */
router.post("/products", validate(createProductSchema), createProduct);

/**
 * @swagger
 * /api/admin/products/{id}/variants:
 *   post:
 *     summary: Add a variant to an existing product
 *     description: >
 *       For a colourway or size that only appears after the product was
 *       created. Stock is settable here because the variant is being made — to
 *       change it later use PATCH /api/admin/variants/{id}/stock.
 *
 *
 *       Size and colour are both optional: a product sold in one form only has
 *       neither. That combination can exist once per product, so a second
 *       variant matching an existing size and colour is refused.
 *
 *
 *       The variant comes back with no photos. Add them through
 *       POST /api/admin/images.
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *         description: The product's Id
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               size: { type: string, nullable: true, example: M }
 *               colour: { type: string, nullable: true, example: Ivory }
 *               stock: { type: integer, minimum: 0, example: 12 }
 *     responses:
 *       201:
 *         description: The created variant
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         description: No or invalid token
 *       403:
 *         $ref: '#/components/responses/AdminOnly'
 *       404:
 *         description: No product has that id
 *       409:
 *         description: That size and colour already exist on this product
 *       500:
 *         description: Internal server error
 */
router.post(
  "/products/:id/variants",
  validate(productIdSchema, "params"),
  validate(createVariantSchema),
  addProductVariant,
);

/**
 * @swagger
 * /api/admin/products/{id}:
 *   patch:
 *     summary: Edit a product's details
 *     description: >
 *       Name, category, price and description. Stock is not settable here — it
 *       belongs to the variant and has its own endpoint.
 *
 *
 *       Only the fields present in the body are written, so saving a price
 *       cannot blank a description the form never loaded. At least one field is
 *       required.
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             minProperties: 1
 *             properties:
 *               name: { type: string }
 *               category: { type: string }
 *               price: { type: number }
 *               description: { type: string, nullable: true }
 *     responses:
 *       200:
 *         description: The updated product
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       403:
 *         $ref: '#/components/responses/AdminOnly'
 *       404:
 *         description: No product has that id
 *       500:
 *         description: Internal server error
 *   delete:
 *     summary: Delete a product
 *     description: >
 *       Removes the product, its variants and their image rows — the foreign
 *       keys cascade.
 *
 *
 *       Refused with a 409 if the product appears on any order: OrderItems
 *       references it without an ON DELETE clause, and deleting it would leave
 *       a blank line in someone's delivered order. Take an unwanted product off
 *       sale by setting its stock to zero instead.
 *
 *
 *       Image files are left on disk. The seeded photography is committed to the
 *       repo and referenced by name in db:seed, so removing the files would
 *       break re-seeding.
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     responses:
 *       200:
 *         description: Deleted
 *       403:
 *         $ref: '#/components/responses/AdminOnly'
 *       404:
 *         description: No product has that id
 *       409:
 *         description: The product has been ordered and cannot be deleted
 *       500:
 *         description: Internal server error
 */
router.patch(
  "/products/:id",
  validate(productIdSchema, "params"),
  validate(updateProductSchema),
  updateProduct,
);

router.delete(
  "/products/:id",
  validate(productIdSchema, "params"),
  deleteProduct,
);

/**
 * @swagger
 * /api/admin/orders:
 *   get:
 *     summary: Every order placed, newest first
 *     description: >
 *       The whole order book with line items, for the admin orders screen.
 *       Unpaginated, like the customer-facing history it mirrors — the screen
 *       filters by status client-side.
 *
 *
 *       The customer name and address come from the copy stored on the order at
 *       checkout, not from the User row, so an order still reads correctly after
 *       the customer edits their profile or deletes their account.
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The order book
 *       403:
 *         $ref: '#/components/responses/AdminOnly'
 *       500:
 *         description: Internal server error
 */
router.get("/orders", getOrders);

/**
 * @swagger
 * /api/admin/stats:
 *   get:
 *     summary: Dashboard figures for a date range
 *     description: >
 *       Everything the admin dashboard plots, in one round trip: the four
 *       headline KPIs, a zero-filled revenue trend, a fixed seven-day summary,
 *       the five newest orders and the five best-selling products.
 *
 *
 *       Cancelled and refunded orders are excluded from every revenue and unit
 *       figure — they carry a TotalAmount that was never kept. `recentOrders` is
 *       the exception and shows all statuses, since it is an activity feed and
 *       hiding a cancellation would defeat its purpose.
 *
 *
 *       `range` scopes the KPIs, the trend, the recent orders and the best
 *       sellers. Two figures deliberately ignore it: `lastSevenDays` is a fixed
 *       window so the panel means the same thing at every filter setting, and
 *       `kpis.customers` is an all-time count, since a customer total is a
 *       standing figure rather than something that accrues over a period.
 *
 *
 *       The trend is bucketed to suit the span — hourly for today, daily up to
 *       90 days, monthly for a year — and every bucket in the window is present
 *       even when nothing sold, so a quiet day plots as zero instead of being
 *       skipped.
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: range
 *         required: false
 *         schema:
 *           type: string
 *           enum: [today, 7d, 30d, 90d, 1y]
 *           default: 30d
 *         description: The window every scoped figure is measured over
 *     responses:
 *       200:
 *         description: The dashboard figures
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         description: No or invalid token
 *       403:
 *         $ref: '#/components/responses/AdminOnly'
 *       500:
 *         description: Internal server error
 */
router.get("/stats", validate(statsRangeSchema, "query"), getStats);

/**
 * @swagger
 * /api/admin/orders/{id}/status:
 *   patch:
 *     summary: Move an order to another status
 *     description: >
 *       Any of the seven statuses, in any order. There is deliberately no state
 *       machine: real fulfilment goes backwards often enough — a shipment
 *       returned to the depot, a refund reversed — that enforcing a sequence
 *       would obstruct more than it protects.
 *
 *
 *       Note this does not restock anything. Cancelling through here is an
 *       administrative correction; the customer's own cancel endpoint is what
 *       returns stock.
 *     tags:
 *       - Admin
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer, minimum: 1 }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [pending, confirmed, processing, shipped, delivered, cancelled, refunded]
 *     responses:
 *       200:
 *         description: The updated order
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       403:
 *         $ref: '#/components/responses/AdminOnly'
 *       404:
 *         description: No order has that id
 *       500:
 *         description: Internal server error
 */
router.patch(
  "/orders/:id/status",
  validate(orderIdSchema, "params"),
  validate(orderStatusSchema),
  updateOrderStatus,
);

export default router;
