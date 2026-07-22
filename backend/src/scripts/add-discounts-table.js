/**
 * Adds the `Discounts` table and the `Orders`.`DiscountId` link to a database
 * that already exists. Nothing else is touched, and every step checks before it
 * writes, so this is safe to re-run.
 *
 * Run with: npm run db:add-discounts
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
 * `code` is unique but nullable: MySQL lets a UNIQUE column hold any number of
 * NULLs, which is what an automatic sale needs — it has no code to type in.
 *
 * `start_at`/`end_at` are both nullable, and the status the admin screen shows
 * is read off them rather than stored: no start means the discount was never
 * scheduled (a draft), no end means it runs until `is_active` is turned off.
 */
const CREATE_DISCOUNTS = `
CREATE TABLE IF NOT EXISTS \`Discounts\` (
    \`Id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`name\` VARCHAR(255) NOT NULL,
    \`description\` TEXT DEFAULT NULL,
    \`type\` ENUM('coupon', 'automatic') NOT NULL,
    \`code\` VARCHAR(50) DEFAULT NULL UNIQUE,
    \`value_type\` ENUM('percentage', 'fixed') NOT NULL,
    \`value\` DECIMAL(10, 2) NOT NULL,
    \`min_order_amount\` DECIMAL(10, 2) DEFAULT NULL,
    \`usage_limit\` INT DEFAULT NULL,
    \`usage_count\` INT NOT NULL DEFAULT 0,
    \`start_at\` DATETIME DEFAULT NULL,
    \`end_at\` DATETIME DEFAULT NULL,
    \`is_active\` BOOLEAN NOT NULL DEFAULT TRUE,
    \`createdAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    \`updatedAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_discount_value CHECK (\`value\` > 0),
    CONSTRAINT chk_discount_percentage CHECK (
        \`value_type\` <> 'percentage' OR \`value\` <= 100
    ),
    CONSTRAINT chk_discount_code CHECK (
        \`type\` <> 'coupon' OR \`code\` IS NOT NULL
    ),
    INDEX idx_discount_window (\`is_active\`, \`start_at\`, \`end_at\`)
)`;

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

async function hasForeignKey(table, constraint) {
  const [rows] = await sequelize.query(
    `SELECT COUNT(*) AS found FROM information_schema.TABLE_CONSTRAINTS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND CONSTRAINT_NAME = ?
       AND CONSTRAINT_TYPE = 'FOREIGN KEY'`,
    { replacements: [config.db.name, table, constraint] },
  );
  return Number(rows[0].found) > 0;
}

async function addDiscounts() {
  try {
    console.log("Connecting to database...");
    await sequelize.authenticate();
    console.log("Database connection established.");

    console.log("Creating Discounts table...");
    await sequelize.query(CREATE_DISCOUNTS);
    console.log("Discounts table created/verified.");

    // DiscountId says which discount was used; DiscountAmount freezes what it
    // took off, so editing a discount later cannot rewrite an old invoice.
    // Existing orders default to 0.00 — nothing came off them.
    if (await hasColumn("Orders", "DiscountId")) {
      console.log("Orders.DiscountId already present.");
    } else {
      await sequelize.query(
        "ALTER TABLE `Orders` ADD COLUMN `DiscountId` INT DEFAULT NULL AFTER `UserId`",
      );
      console.log("Added Orders.DiscountId.");
    }

    if (await hasColumn("Orders", "DiscountAmount")) {
      console.log("Orders.DiscountAmount already present.");
    } else {
      await sequelize.query(
        "ALTER TABLE `Orders` ADD COLUMN `DiscountAmount` DECIMAL(10, 2) " +
          "NOT NULL DEFAULT 0.00 AFTER `TotalAmount`",
      );
      console.log("Added Orders.DiscountAmount.");
    }

    if (await hasForeignKey("Orders", "fk_orders_discount")) {
      console.log("Orders.DiscountId foreign key already present.");
    } else {
      await sequelize.query(
        "ALTER TABLE `Orders` ADD CONSTRAINT `fk_orders_discount` " +
          "FOREIGN KEY (`DiscountId`) REFERENCES `Discounts`(`Id`) ON DELETE SET NULL",
      );
      console.log("Added Orders.DiscountId foreign key.");
    }

    console.log("Done.");
    process.exit(0);
  } catch (error) {
    console.error("Error adding discounts table:", error.message);
    console.error(error);
    process.exit(1);
  }
}

addDiscounts();
