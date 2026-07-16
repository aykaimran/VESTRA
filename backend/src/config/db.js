/**
 * @file The Sequelize instance shared by every model.
 *
 * Connection settings come from the environment (see .env.example); the values
 * hard-coded here are fallbacks for a stock local MySQL install and are not
 * meant for production.
 *
 * Importing this module builds the connection pool but does not open a
 * connection — server.js calls `sequelize.authenticate()` on boot to do that.
 * Because config is read at import time, this must be imported only after
 * dotenv has run.
 */

import { Sequelize } from "sequelize";

const sequelize = new Sequelize(
  process.env.DB_NAME || "ecommerce",
  process.env.DB_USER || "root",
  process.env.DB_PASSWORD || "admin",
  {
    host: process.env.DB_HOST || "localhost",
    port: process.env.DB_PORT || 3306,
    dialect: "mysql",
    logging: false,
    pool: {
      max: 10,
      min: 0,
      acquire: 30000, // ms to wait for a free connection before erroring
      idle: 10000, // ms a connection may sit unused before being released
    },
  }
);

export default sequelize;
