/**
 * @file Products model — a sellable item in the catalogue.
 *
 * Maps the `Products` table. A product is the general listing (name, category,
 * base price); the concrete sizes and colours a customer actually buys live in
 * ProductVariants, and stock is tracked there rather than here.
 *
 * `details` is a free-form JSON column for attributes that do not warrant their
 * own column (fabric, care instructions, and so on).
 *
 * Import from ./index.js, not from here directly — see that file for why.
 */

import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const Products = sequelize.define(
  "Products",
  {
    Id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    Name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    Description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    Category: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    Price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    count: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
    },
    details: {
      type: DataTypes.JSON,
      allowNull: true,
    },
  },
  {
    tableName: "Products",
    timestamps: false,
  }
);

export default Products;
