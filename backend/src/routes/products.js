/**
 * Public product catalogue routes: list all products and fetch one by id.
 * Their OpenAPI documentation lives in ../docs/paths/products.yml.
 */

import { Router } from "express";
import {
  getProducts,
  getProductById,
} from "../controllers/productController.js";
import { validate } from "../middleware/validate.js";
import { productIdSchema, getProductsQuerySchema } from "../schema/product.js";

const router = Router();

router.query("/", validate(getProductsQuerySchema), getProducts);

router.get("/:id", validate(productIdSchema, "params"), getProductById);

export default router;
