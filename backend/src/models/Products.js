/**
 * Maps the `Products` table. Column names match the seed.js schema exactly.
 * A product is the general listing (name, category, base price);
 * the concrete sizes and colours a customer buys live in ProductVariants,
 * and stock is tracked there rather than here.
 */

import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const Products = sequelize.define(
  "Products",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    code: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    categoryId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    price: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    salesCount: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: 0,
    },
    details: {
      type: DataTypes.JSON,
      allowNull: true,
    },

    /*
    details structure:
    {
      "tags": ["New Arrival", "Formal Fit"]
    }
    */
  },
  {
    tableName: "Products",
    timestamps: true,
  },
);

export default Products;
