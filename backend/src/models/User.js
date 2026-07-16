/**
 * @file User model — a registered customer account.
 *
 * Maps the `User` table. Column names are capitalised (and "Postal Code"
 * contains a space) to match the existing schema, so they must be quoted and
 * referenced exactly as written when querying.
 *
 * Password is nullable and GoogleId exists to allow for OAuth sign-ups that
 * have no local password. Neither is wired up yet — the Google button on the
 * frontend is presentational only.
 *
 * Import from ./index.js, not from here directly — see that file for why.
 */

import { DataTypes } from "sequelize";
import sequelize from "../config/db.js";

const User = sequelize.define(
  "User",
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
    Email: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
    },
    Password: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    Phone: {
      type: DataTypes.STRING(50),
      allowNull: true,
    },
    Address: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    City: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    State: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    "Postal Code": {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    GoogleId: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    details: {
      type: DataTypes.JSON,
      allowNull: true,
    },
  },
  {
    tableName: "User",
    timestamps: false,
  }
);

export default User;
