/**
 * Import models from here rather than from their individual files: the
 * association calls below only run as a side effect of loading this module, so
 * a model imported directly would have no `include`/eager-loading support.
 */

import sequelize from "../config/db.js";
import User from "./User.js";
import Orders from "./Orders.js";
import Products from "./Products.js";
import ProductVariants from "./ProductVariants.js";
import OrderItems from "./OrderItems.js";
import Discounts from "./Discounts.js";
import Categories from "./Categories.js";
import Reviews from "./Reviews.js";

// User (1) --- (N) Orders   [Orders.userId ON DELETE SET NULL]
User.hasMany(Orders, { foreignKey: "userId", onDelete: "SET NULL" });
Orders.belongsTo(User, { foreignKey: "userId" });

// User (1) --- (N) Reviews   [Reviews.userId ON DELETE CASCADE]
User.hasMany(Reviews, { foreignKey: "userId", onDelete: "CASCADE" });
Reviews.belongsTo(User, { foreignKey: "userId" });

// Orders (1) --- (N) OrderItems   [OrderItems.orderId ON DELETE CASCADE]
Orders.hasMany(OrderItems, { foreignKey: "orderId", onDelete: "CASCADE" });
OrderItems.belongsTo(Orders, { foreignKey: "orderId" });

// Orders (1) --- (N) Reviews   [Reviews.orderId ON DELETE CASCADE]
Orders.hasMany(Reviews, { foreignKey: "orderId", onDelete: "CASCADE" });
Reviews.belongsTo(Orders, { foreignKey: "orderId" });

// Products (1) --- (N) ProductVariants   [ProductVariants.productId ON DELETE CASCADE]
Products.hasMany(ProductVariants, {
  foreignKey: "productId",
  onDelete: "CASCADE",
});
ProductVariants.belongsTo(Products, { foreignKey: "productId" });

// Products (1) --- (N) OrderItems   [OrderItems.productId — RESTRICT (default)]
Products.hasMany(OrderItems, { foreignKey: "productId" });
OrderItems.belongsTo(Products, { foreignKey: "productId" });

// Products (1) --- (N) Reviews   [Reviews.productId ON DELETE CASCADE]
Products.hasMany(Reviews, { foreignKey: "productId", onDelete: "CASCADE" });
Reviews.belongsTo(Products, { foreignKey: "productId" });

// ProductVariants (1) --- (N) OrderItems   [OrderItems.productVariantId ON DELETE SET NULL]
ProductVariants.hasMany(OrderItems, {
  foreignKey: "productVariantId",
  onDelete: "SET NULL",
});
OrderItems.belongsTo(ProductVariants, { foreignKey: "productVariantId" });

// ProductVariants (1) --- (N) Reviews   [Reviews.variantId ON DELETE SET NULL]
ProductVariants.hasMany(Reviews, {
  foreignKey: "variantId",
  onDelete: "SET NULL",
});
Reviews.belongsTo(ProductVariants, { foreignKey: "variantId" });

// Categories (1) --- (N) Products   [Products.categoryId ON DELETE RESTRICT]
Categories.hasMany(Products, { foreignKey: "categoryId" });
Products.belongsTo(Categories, { foreignKey: "categoryId", as: "Category" });

// Discounts (1) --- (N) Orders   [Orders.discountId ON DELETE SET NULL]
Discounts.hasMany(Orders, { foreignKey: "discountId", onDelete: "SET NULL" });
Orders.belongsTo(Discounts, { foreignKey: "discountId" });

export {
  sequelize,
  User,
  Orders,
  Products,
  ProductVariants,
  OrderItems,
  Discounts,
  Categories,
  Reviews,
};