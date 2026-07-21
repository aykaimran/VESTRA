/**
 * Maps the `OrderItems` table. `Price` is the unit price captured when the
 * order was placed, so later price changes do not rewrite order history.
 */

import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const OrderItems = sequelize.define(
  "OrderItems",
  {
    Id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    OrderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    ProductId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    VariantId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    Quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    Price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
  },
  {
    tableName: "OrderItems",
    timestamps: false,
  },
);

export default OrderItems;
