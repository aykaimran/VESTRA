/**
 * Adds `User`.`IsBlocked` to a database that already exists. Existing accounts
 * default to not blocked, so running this changes nobody's access.
 *
 * Run with: npm run db:add-user-blocking
 */

import { Sequelize } from "sequelize";
import path from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
import config from "../config/config.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// try to import logger, fallback to console if not available
let logger;
try {
  const loggerPath = path.join(__dirname, "../../../logger.js");
  const require = createRequire(import.meta.url);
  logger = require(loggerPath);
} catch (error) {
  logger = {
    info: console.log,
    error: console.error,
    warn: console.warn,
  };
  console.log("logger not found, using console fallback");
}

const sequelize = new Sequelize(
  config.db.name,
  config.db.user,
  config.db.password,
  {
    host: config.db.host,
    dialect: config.db.dialect,
    logging: (msg) => logger.info(msg),
  },
);

/**
 * MySQL has no ADD COLUMN IF NOT EXISTS, hence the information_schema check.
 */
async function hasColumn(table, column) {
  const [rows] = await sequelize.query(
    `SELECT COUNT(*) AS found FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    { replacements: [config.db.name, table, column] },
  );
  return Number(rows[0].found) > 0;
}

async function addUserBlocking() {
  try {
    console.log("Connecting to database...");
    await sequelize.authenticate();
    console.log("Database connection established.");

    if (await hasColumn("User", "IsBlocked")) {
      console.log("User.IsBlocked already present.");
    } else {
      await sequelize.query(
        "ALTER TABLE `User` ADD COLUMN `IsBlocked` BOOLEAN NOT NULL DEFAULT FALSE AFTER `Role`",
      );
      console.log("Added User.IsBlocked.");
    }

    const [[{ blocked, total }]] = await sequelize.query(
      "SELECT COUNT(*) AS total, SUM(`IsBlocked`) AS blocked FROM `User`",
    );
    console.log(`${Number(blocked) || 0} of ${total} account(s) blocked.`);

    console.log("Done.");
    process.exit(0);
  } catch (error) {
    console.error("Error adding user blocking:", error.message);
    console.error(error);
    process.exit(1);
  }
}

addUserBlocking();
