/**
 * @file ProductVariants model — one buyable size/colour combination of a product.
 *
 * Maps the `ProductVariants` table. This is the level stock is counted at, and
 * what ProductImage rows and OrderItems point to.
 *
 * Import from ./index.js, not from here directly — see that file for why.
 */

import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const ProductVariants = sequelize.define(
  "ProductVariants",
  {
    Id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    ProductId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    size: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    colour: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    StockQuantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
  },
  {
    tableName: "ProductVariants",
    timestamps: false,
  }
);

export default ProductVariants;
