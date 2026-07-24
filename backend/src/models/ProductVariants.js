/**
 * Maps the `ProductVariants` table. Column names match the seed.js schema.
 * This is the level stock is counted at. Images are stored as a JSON array
 * on the `images` column (each element: { imageUrl: string }).
 * There is no separate ProductImage table in this schema.
 */

import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const ProductVariants = sequelize.define(
  "ProductVariants",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    productId: {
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
    stockQuantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    images: {
      type: DataTypes.JSON,
      allowNull: true,
    },
  },
  {
    tableName: "ProductVariants",
    timestamps: true,
  },
);

export default ProductVariants;
