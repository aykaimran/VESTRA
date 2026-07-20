/**
 * The shared Sequelize instance, configured from config.js. Importing it builds
 * the connection pool but does not open a connection — server.js calls
 * `sequelize.authenticate()` on boot to do that.
 */

import { Sequelize } from "sequelize";
import config from "./config.js";

const { name, user, password, host, port, dialect, pool } = config.db;
const sequelize = new Sequelize(name, user, password, {
  host,
  port,
  dialect,
  logging: false,
  pool,
});

export default sequelize;
