/**
 * Maps the `Categories` table. Column names match the seed.js schema.
 * The catalogue's shoppable groups.
 */

import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const Categories = sequelize.define(
  "Categories",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    isVisible: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
    },
  },
  {
    tableName: "Categories",
    timestamps: true,
  },
);

export default Categories;
