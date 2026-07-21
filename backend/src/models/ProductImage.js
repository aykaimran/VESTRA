/**
 * Maps the `ProductImage` table. Images hang off a variant rather than a
 * product, so each colourway can show its own photos.
 */

import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const ProductImage = sequelize.define(
  "ProductImage",
  {
    Id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    variantId: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    Image_url: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    display_order: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        isIn: [[0, 1, 2, 3, 4]],
      },
    },
  },
  {
    tableName: "ProductImage",
    timestamps: false,
  },
);

export default ProductImage;
