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
import ProductImage from "./ProductImage.js";
import OrderItems from "./OrderItems.js";
import Discounts from "./Discounts.js";
import Categories from "./Categories.js";

// User (1) --- (N) Orders   [Orders.UserId ON DELETE SET NULL]
User.hasMany(Orders, { foreignKey: "UserId", onDelete: "SET NULL" });
Orders.belongsTo(User, { foreignKey: "UserId" });

// Orders (1) --- (N) OrderItems   [OrderItems.OrderId ON DELETE CASCADE]
Orders.hasMany(OrderItems, { foreignKey: "OrderId", onDelete: "CASCADE" });
OrderItems.belongsTo(Orders, { foreignKey: "OrderId" });

// Products (1) --- (N) ProductVariants   [ProductVariants.ProductId ON DELETE CASCADE]
Products.hasMany(ProductVariants, {
  foreignKey: "ProductId",
  onDelete: "CASCADE",
});
ProductVariants.belongsTo(Products, { foreignKey: "ProductId" });

// ProductVariants (1) --- (N) ProductImage   [ProductImage.variantId ON DELETE CASCADE]
ProductVariants.hasMany(ProductImage, {
  foreignKey: "variantId",
  onDelete: "CASCADE",
});
ProductImage.belongsTo(ProductVariants, { foreignKey: "variantId" });

// Products (1) --- (N) OrderItems   [OrderItems.ProductId — RESTRICT (default)]
Products.hasMany(OrderItems, { foreignKey: "ProductId" });
OrderItems.belongsTo(Products, { foreignKey: "ProductId" });

// ProductVariants (1) --- (N) OrderItems   [OrderItems.VariantId ON DELETE SET NULL]
ProductVariants.hasMany(OrderItems, {
  foreignKey: "VariantId",
  onDelete: "SET NULL",
});
OrderItems.belongsTo(ProductVariants, { foreignKey: "VariantId" });

// Categories (1) --- (N) Products   [Products.CategoryId ON DELETE RESTRICT]
Categories.hasMany(Products, { foreignKey: "CategoryId" });
Products.belongsTo(Categories, { foreignKey: "CategoryId", as: "Category" });

// Discounts (1) --- (N) Orders   [Orders.DiscountId ON DELETE SET NULL]
Discounts.hasMany(Orders, { foreignKey: "DiscountId", onDelete: "SET NULL" });
Orders.belongsTo(Discounts, { foreignKey: "DiscountId" });

export {
  sequelize,
  User,
  Orders,
  Products,
  ProductVariants,
  ProductImage,
  OrderItems,
  Discounts,
  Categories,
};
