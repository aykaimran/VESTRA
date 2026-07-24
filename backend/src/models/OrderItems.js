/**
 * Maps the `OrderItems` table. Column names match the seed.js schema.
 * `price` is the unit price captured when the order was placed, so later
 * price changes do not rewrite order history.
 * The FK to ProductVariants is `productVariantId` (as in the real DB).
 */

import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const OrderItems = sequelize.define(
  "OrderItems",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    productId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    productVariantId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
  },
  {
    tableName: "OrderItems",
    timestamps: true,
  },
);

export default OrderItems;
