/**
 * Maps the `Users` table. Column names match the seed.js schema exactly
 * (lowercase camelCase). The table is "Users" (plural) as created by seed.js.
 */

import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";
import config from "../config/config.js";

const User = sequelize.define(
  "User",
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },
    name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
    },
    password: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    phone: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    address: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    city: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    state: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    postalCode: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    googleId: {
      type: DataTypes.STRING(255),
      allowNull: true,
      unique: true, 
    },
    role: {
      type: DataTypes.ENUM("customer", "admin"),
      allowNull: false,
      defaultValue: "customer",
    },
    isBlocked: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    details: {
      type: DataTypes.JSON,
      allowNull: true,
    },
    lastOrderDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    tableName: "Users",
    timestamps: true,
  },
);

User.prototype.toJSON = function () {
  const values = { ...this.get() };
  delete values.password;
  
  if (values.createdAt) {
    values.createdAt = values.createdAt.toISOString();
  }
  if (values.updatedAt) {
    values.updatedAt = values.updatedAt.toISOString();
  }
  if (values.lastOrderDate) {
    values.lastOrderDate = values.lastOrderDate.toISOString();
  }
  
  if (values.details && values.details.profileImage) {
    if (!/^https?:\/\//i.test(values.details.profileImage)) {
      values.details.profileImage = `${config.server.publicUrl}${values.details.profileImage.startsWith("/") ? "" : "/"}${values.details.profileImage}`;
    }
  }
  
  return values;
};

export default User;