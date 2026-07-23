/**
 * Creates the database and its tables from the SQL below, with IF NOT EXISTS
 * throughout so it is safe to re-run. Run it before seeding.
 */

import { Sequelize } from "sequelize";
import path from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
import config from "../config/config.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

//try to import logger, fallback to console if not available
let logger;
try {
  const loggerPath = path.join(__dirname, "../../../logger.js");
  const require = createRequire(import.meta.url); //gives you url of current file, so you can use it to create a require function
  logger = require(loggerPath);
} catch (error) {
  logger = {
    info: console.log,
    error: console.error,
    warn: console.warn,
  };
  console.log("logger not found, using console fallback");
}

// Its own instance rather than config/db.js's, so the SQL below can log through
// the logger above.
const sequelize = new Sequelize(
  config.db.name,
  config.db.user,
  config.db.password,
  {
    host: config.db.host,
    dialect: config.db.dialect,
    logging: (msg) => logger.info(msg) || console.log(msg),
  },
);

const createTablesSQL = `
-- Create User table
CREATE TABLE IF NOT EXISTS \`User\` (
    \`Id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`Name\` VARCHAR(255) NOT NULL,
    \`Email\` VARCHAR(255) NOT NULL UNIQUE,
    \`Password\` VARCHAR(255) DEFAULT NULL,
    \`Phone\` VARCHAR(50) DEFAULT NULL,
    \`Address\` VARCHAR(255) DEFAULT NULL,
    \`City\` VARCHAR(100) DEFAULT NULL,
    \`State\` VARCHAR(100) DEFAULT NULL,
    \`Postal Code\` VARCHAR(20) DEFAULT NULL,
    \`GoogleId\` VARCHAR(255) DEFAULT NULL,
    \`Role\` ENUM('customer', 'admin') NOT NULL DEFAULT 'customer',
    \`IsBlocked\` BOOLEAN NOT NULL DEFAULT FALSE,
    \`details\` JSON DEFAULT NULL,
    \`createdAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    \`updatedAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create Categories table (before Products, which points at it)
CREATE TABLE IF NOT EXISTS \`Categories\` (
    \`Id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`Name\` VARCHAR(100) NOT NULL UNIQUE,
    \`Description\` TEXT DEFAULT NULL,
    \`IsVisible\` BOOLEAN NOT NULL DEFAULT TRUE,
    \`createdAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    \`updatedAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create Products table
CREATE TABLE IF NOT EXISTS \`Products\` (
    \`Id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`Name\` VARCHAR(255) NOT NULL,
    \`Description\` TEXT DEFAULT NULL,
    \`CategoryId\` INT NOT NULL,
    \`Price\` DECIMAL(10, 2) NOT NULL,
    \`count\` INT DEFAULT 0,
    \`details\` JSON DEFAULT NULL,
    \`createdAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    \`updatedAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT \`fk_products_category\`
        FOREIGN KEY (\`CategoryId\`) REFERENCES \`Categories\`(\`Id\`) ON DELETE RESTRICT
);

-- Create ProductVariants table
CREATE TABLE IF NOT EXISTS \`ProductVariants\` (
    \`Id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`ProductId\` INT,
    \`size\` VARCHAR(50) DEFAULT NULL,
    \`colour\` VARCHAR(50) DEFAULT NULL,
    \`StockQuantity\` INT NOT NULL DEFAULT 0,
    \`createdAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    \`updatedAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (\`ProductId\`) REFERENCES \`Products\`(\`Id\`) ON DELETE CASCADE
);

-- Create ProductImage table
CREATE TABLE IF NOT EXISTS \`ProductImage\` (
    \`Id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`variantId\` INT,
    \`Image_url\` VARCHAR(500) NOT NULL,
    \`display_order\` INT NOT NULL,
    \`createdAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    \`updatedAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (\`variantId\`) REFERENCES \`ProductVariants\`(\`Id\`) ON DELETE CASCADE,
    CONSTRAINT chk_display_order CHECK (\`display_order\` IN (0, 1, 2, 3, 4))
);

-- Create Discounts table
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
);

-- Create Orders table
CREATE TABLE IF NOT EXISTS \`Orders\` (
    \`Id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`UserId\` INT,
    \`DiscountId\` INT DEFAULT NULL,
    \`OrderNo\` VARCHAR(100) NOT NULL UNIQUE,
    \`TotalAmount\` DECIMAL(10, 2) NOT NULL,
    \`DiscountAmount\` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    \`Status\` ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded') NOT NULL,
    \`Address\` VARCHAR(255) NOT NULL,
    \`City\` VARCHAR(100) NOT NULL,
    \`State\` VARCHAR(100) NOT NULL,
    \`Postal Code\` VARCHAR(20) NOT NULL,
    \`details\` JSON DEFAULT NULL,
    \`createdAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    \`updatedAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (\`UserId\`) REFERENCES \`User\`(\`Id\`) ON DELETE SET NULL,
    CONSTRAINT fk_orders_discount FOREIGN KEY (\`DiscountId\`)
        REFERENCES \`Discounts\`(\`Id\`) ON DELETE SET NULL
);

-- Create OrderItems table
CREATE TABLE IF NOT EXISTS \`OrderItems\` (
    \`Id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`OrderId\` INT NOT NULL,
    \`ProductId\` INT NOT NULL,
    \`VariantId\` INT DEFAULT NULL,
    \`Quantity\` INT NOT NULL,
    \`Price\` DECIMAL(10, 2) NOT NULL,
    \`createdAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    \`updatedAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (\`OrderId\`) REFERENCES \`Orders\`(\`Id\`) ON DELETE CASCADE,
    FOREIGN KEY (\`ProductId\`) REFERENCES \`Products\`(\`Id\`),
    FOREIGN KEY (\`VariantId\`) REFERENCES \`ProductVariants\`(\`Id\`) ON DELETE SET NULL
);
`;

/**
 * Splits the script above into individual statements. Safe as a plain split on
 * ';' only because the SQL is a fixed literal in this file with no semicolon
 * inside any string or comment — do not point it at SQL from anywhere else.
 */
const splitStatements = (sql) =>
  sql
    .split(";")
    .map((statement) => statement.trim())
    .filter(
      (statement) =>
        statement &&
        !statement.split("\n").every((line) => line.trim().startsWith("--")),
    );

/**
 * Adds a column to an existing table, doing nothing if it is already there.
 *
 * CREATE TABLE IF NOT EXISTS above only helps a fresh database — it skips a
 * table that exists and leaves its columns as they were, so a database created
 * before a column was added would never gain it. MySQL has no
 * ADD COLUMN IF NOT EXISTS, hence the information_schema check.
 */
async function addColumnIfMissing(table, column, definition) {
  const [rows] = await sequelize.query(
    `SELECT COUNT(*) AS found FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    { replacements: [config.db.name, table, column] },
  );

  if (Number(rows[0].found) > 0) return false;

  await sequelize.query(
    `ALTER TABLE \`${table}\` ADD COLUMN \`${column}\` ${definition}`,
  );
  logger.info(`Added ${table}.${column}`);
  return true;
}

async function setupDatabase() {
  try {
    console.log("Connecting to database...");
    await sequelize.authenticate();
    console.log("Database connection established.");

    // Create database if it doesn't exist
    const dbName = config.db.name;
    await sequelize.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    console.log(`Database '${dbName}' created/verified.`);

    // Switch to the database
    await sequelize.query(`USE \`${dbName}\``);

    console.log("Creating tables...");

    // One statement per query. mysql2 opens the connection with
    // multipleStatements off, so handing it the whole script at once fails on
    // everything after the first CREATE TABLE — the tables that survived were
    // made before this script grew past one statement.
    for (const statement of splitStatements(createTablesSQL)) {
      await sequelize.query(statement);
    }
    console.log("Tables created successfully!");

    // Catches up databases that were created before these columns existed.
    console.log("Checking for missing columns...");
    await addColumnIfMissing(
      "User",
      "Role",
      "ENUM('customer', 'admin') NOT NULL DEFAULT 'customer' AFTER `GoogleId`",
    );
    // Only the column, not its foreign key — run `npm run db:add-discounts` to
    // catch an older database up properly, it adds the constraint too.
    await addColumnIfMissing(
      "Orders",
      "DiscountId",
      "INT DEFAULT NULL AFTER `UserId`",
    );
    await addColumnIfMissing(
      "Orders",
      "DiscountAmount",
      "DECIMAL(10, 2) NOT NULL DEFAULT 0.00 AFTER `TotalAmount`",
    );
    await addColumnIfMissing(
      "User",
      "IsBlocked",
      "BOOLEAN NOT NULL DEFAULT FALSE AFTER `Role`",
    );
    console.log("Columns up to date.");

    process.exit(0);
  } catch (error) {
    console.error("Error setting up database:", error.message);
    console.error(error);
    process.exit(1);
  }
}

setupDatabase();
