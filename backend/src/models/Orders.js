/**
 * @file Orders model — a placed order and where it is being shipped.
 *
 * Maps the `Orders` table. The line items belong to OrderItems; this row holds
 * the total, the status and a copy of the delivery address.
 *
 * The address is stored on the order rather than read from the user, so it
 * stays as it was at purchase time even if the customer later edits their
 * profile. UserId is nullable (ON DELETE SET NULL) for the same reason: orders
 * survive as records after an account is deleted.
 *
 * Import from ./index.js, not from here directly — see that file for why.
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
    OrderNo: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    TotalAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    Status: {
      type: DataTypes.ENUM(
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
        "refunded"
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
    timestamps: false,
  }
);

export default Orders;
