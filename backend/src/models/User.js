/**
 * Maps the `Users` table. Column names match the seed.js schema exactly
 * (lowercase camelCase). The table is "Users" (plural) as created by seed.js.
 */

import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";
import config from "../config/config.js";
import { USER_ROLES } from "../constants/index.js";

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
      type: DataTypes.ENUM(USER_ROLES.CUSTOMER, USER_ROLES.ADMIN),
      allowNull: false,
      defaultValue: USER_ROLES.CUSTOMER,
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
    /*
    details structure:
    {
      profileImage: "imageFilename",
      provider: "google",
    }
    */
    lastOrderDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    resetSecret: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    resetSecretExpiry: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    isSecretUsed: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
  },
  {
    tableName: "Users",
    timestamps: true,
  },
);

User.prototype.toJSON = function (requirePassword = false) {
  const values = { ...this.get() };
  if (!requirePassword) {
    delete values.password;
  }
  delete values.googleId;
  delete values.resetSecret;
  delete values.resetSecretExpiry;
  delete values.isSecretUsed;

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
      const cleanImg = values.details.profileImage.replace(/^\/?(api\/)?profile\//i, "").replace(/^\//, "");
      values.details.profileImage = `${config.server.publicUrl}${config.uploads.profileRoute}/${cleanImg}`;
    }
  }

  return values;
};

export default User;
