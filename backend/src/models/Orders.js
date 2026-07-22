/**
 * Maps the `Orders` table. The line items belong to OrderItems; this row holds
 * the total, the status and a copy of the delivery address, kept as it was at
 * purchase time even if the customer later edits their profile.
 */

import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const Orders = sequelize.define(
  "Orders",
  {
    Id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    UserId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    DiscountId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    OrderNo: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    TotalAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    DiscountAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
    },
    Status: {
      type: DataTypes.ENUM(
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "refunded",
      ),
      allowNull: false,
    },
    Address: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    City: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    State: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    "Postal Code": {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    details: {
      type: DataTypes.JSON,
      allowNull: true,
    },
  },
  {
    tableName: "Orders",
    timestamps: true,
  },
);

export default Orders;
