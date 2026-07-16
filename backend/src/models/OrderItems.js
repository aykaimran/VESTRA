/**
 * @file OrderItems model — a single line item within an order.
 *
 * Maps the `OrderItems` table. `Price` is the unit price captured when the
 * order was placed, deliberately duplicated from Products.Price so that later
 * price changes do not rewrite order history.
 *
 * Import from ./index.js, not from here directly — see that file for why.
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
  }
);

export default OrderItems;
