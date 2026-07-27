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
  addVariantImage,
  createProduct,
  addProductVariant,
  updateProduct,
  deleteProduct,
  getOrders,
  updateOrderStatus,
  getStats,
  updateProductVariant,
  deleteProductVariant,
} from "../controllers/adminController.js";
import {
  getDiscounts,
  createDiscount,
  updateDiscount,
  deleteDiscount,
} from "../controllers/discountController.js";
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";
import { getUsers, updateUser } from "../controllers/userController.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import {
  productIdSchema,
  variantIdSchema,
  orderIdSchema,
  createProductSchema,
  createVariantSchema,
  updateProductSchema,
  imageSchema,
  orderStatusSchema,
  statsRangeSchema,
  updateVariantSchema,
} from "../schema/admin.js";
import {
  discountIdSchema,
  createDiscountSchema,
  updateDiscountSchema,
} from "../schema/discount.js";
import {
  categoryIdSchema,
  createCategorySchema,
  updateCategorySchema,
} from "../schema/category.js";
import { userIdSchema, updateUserSchema } from "../schema/user.js";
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
  
  limits: { fileSize: config.uploads.maxFileSize * 1024 * 1024, files: 1 },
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
    const limitMb = Math.round(config.uploads.maxFileSize);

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

router.get("/products", getStockOverview);

router.patch(
  "/variants/:id",
  validate(variantIdSchema, "params"),
  validate(updateVariantSchema),
  updateProductVariant,
);

router.delete(
  "/variants/:id",
  validate(variantIdSchema, "params"),
  deleteProductVariant,
);

router.post(
  "/images",
  receiveImage,
  discardOnFailure,
  validate(imageSchema),
  addVariantImage,
);

router.post("/products", validate(createProductSchema), createProduct);

router.post(
  "/products/:id/variants",
  validate(productIdSchema, "params"),
  validate(createVariantSchema),
  addProductVariant,
);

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

router.get("/orders", getOrders);

router.get("/stats", validate(statsRangeSchema, "query"), getStats);

router.patch(
  "/orders/:id/status",
  validate(orderIdSchema, "params"),
  validate(orderStatusSchema),
  updateOrderStatus,
);

router.get("/discounts", getDiscounts);

router.post("/discounts", validate(createDiscountSchema), createDiscount);

router.patch(
  "/discounts/:id",
  validate(discountIdSchema, "params"),
  validate(updateDiscountSchema),
  updateDiscount,
);

router.delete(
  "/discounts/:id",
  validate(discountIdSchema, "params"),
  deleteDiscount,
);

router.get("/categories", getCategories);

router.post("/categories", validate(createCategorySchema), createCategory);

router.patch(
  "/categories/:id",
  validate(categoryIdSchema, "params"),
  validate(updateCategorySchema),
  updateCategory,
);

router.delete(
  "/categories/:id",
  validate(categoryIdSchema, "params"),
  deleteCategory,
);

router.get("/users", getUsers);

router.patch(
  "/users/:id",
  validate(userIdSchema, "params"),
  validate(updateUserSchema),
  updateUser,
);

export default router;
