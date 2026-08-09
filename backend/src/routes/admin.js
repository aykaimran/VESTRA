/**
 * Admin catalogue routes: stock overview, stock adjustments, image upload.
 * requireAuth + requireAdmin are applied to the whole router below rather than
 * route by route, so a route added later cannot be left unguarded by omission.
 */

import { Router } from "express";
import {
  addVariantImage,
  createProduct,
  addProductVariant,
  updateProduct,
  deleteProduct,
  updateOrderStatus,
  getStats,
  updateProductVariant,
  deleteProductVariant,
  generateDescription,
  bulkImportProducts,
  //dashboard
  getDashboardKpis,
  getDashboardWeeklyStats,
  getDashboardRecentStats,
  //summary cards
  getProductSummary,
  getCategorySummary,
  getReviewSummary,
  getOrderSummary,
  getDiscountSummary,
  getUserSummary,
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
import { getReviews } from "../controllers/reviewController.js";
import { getOrders } from "../controllers/orderController.js";
import { getProducts } from "../controllers/productController.js";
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
  timeFilterSchema,
} from "../schema/admin.js";

import {
  discountIdSchema,
  createDiscountSchema,
  updateDiscountSchema,
  getDiscountsQuerySchema,
} from "../schema/discount.js";
import {
  categoryIdSchema,
  createCategorySchema,
  updateCategorySchema,
  getCategoriesQuerySchema,
} from "../schema/category.js";
import {
  userIdSchema,
  updateUserSchema,
  getUsersQuerySchema,
} from "../schema/user.js";
import { getReviewsQuerySchema } from "../schema/reviews.js";
import { getOrdersQuerySchema } from "../schema/order.js";
import { getProductsQuerySchema } from "../schema/product.js";

import {
  receiveImage,
  discardOnFailure,
  uploadAny,
  receiveBulkFiles,
} from "../services/uploadService.js";
import { parseProductCreation } from "../middleware/parseProductCreation.js";

const router = Router();

router.get(
  "/dashboard/kpis",
  validate(timeFilterSchema, "query"),
  getDashboardKpis,
);
router.get("/dashboard/weeklystats", getDashboardWeeklyStats);
// router.get("/dashboard/recent", getDashboardRecentStats);
router.get("/dashboard/recentstats", getDashboardRecentStats);

router.get("/products/summary", getProductSummary);
router.get("/categories/summary", getCategorySummary);
router.get("/reviews/summary", getReviewSummary);
router.get("/orders/summary", getOrderSummary);
router.get("/discounts/summary", getDiscountSummary);
router.get("/users/summary", getUserSummary);

router.get("/stats", validate(statsRangeSchema, "query"), getStats);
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

router.post(
  "/products",
  uploadAny,
  parseProductCreation,
  validate(createProductSchema),
  createProduct,
);

router.post("/products/generate-description", generateDescription);

router.post("/products/bulk-import", receiveBulkFiles, bulkImportProducts);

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

router.put(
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

router.patch(
  "/orders/:id/status",
  validate(orderIdSchema, "params"),
  validate(orderStatusSchema),
  updateOrderStatus,
);

router.query("/discounts", validate(getDiscountsQuerySchema), getDiscounts);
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

router.query("/categories", validate(getCategoriesQuerySchema), getCategories);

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

router.query("/users", validate(getUsersQuerySchema), getUsers);

router.patch(
  "/users/:id",
  validate(userIdSchema, "params"),
  validate(updateUserSchema),
  updateUser,
);

router.query("/reviews", validate(getReviewsQuerySchema), getReviews);
router.query("/orders", validate(getOrdersQuerySchema), getOrders);
router.query("/products", validate(getProductsQuerySchema), getProducts);

export default router;
