/**
 * Adds the `Categories` table to a database that already exists, backfills it
 * from the categories products are already filed under, then moves products off
 * the free-text `Category` column onto a `CategoryId` foreign key.
 */

import { Sequelize } from "sequelize";
import path from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
import config from "../config/config.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
 * `Name` is UNIQUE and the same VARCHAR(100) as `Products`.`Category`, so the
 * two line up for the count join the admin list does. MySQL's default collation
 * is case-insensitive, which is what we want: "Sarees" and "sarees" should not
 * be two categories.
 *
 * `IsVisible` is the storefront switch. Nothing on the client side reads it
 * yet — the admin screen is the only thing that sets it for now.
 */
const CREATE_CATEGORIES = `
CREATE TABLE IF NOT EXISTS \`Categories\` (
    \`Id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`Name\` VARCHAR(100) NOT NULL UNIQUE,
    \`Description\` TEXT DEFAULT NULL,
    \`IsVisible\` BOOLEAN NOT NULL DEFAULT TRUE,
    \`createdAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    \`updatedAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
)`;

/**
 * Everything products are already filed under becomes a row, so the dropdown on
 * the products screen is useful the moment this runs and no existing product is
 * left pointing at a category that is not in the list. INSERT IGNORE leans on
 * the UNIQUE key to skip what is already there, which is what makes a re-run a
 * no-op.
 */
const BACKFILL_FROM_PRODUCTS = `
INSERT IGNORE INTO \`Categories\` (\`Name\`)
SELECT DISTINCT \`Category\` FROM \`Products\`
WHERE \`Category\` IS NOT NULL AND TRIM(\`Category\`) <> ''`;

/**
 * Matches the old name against the new table. Done as a JOIN rather than a
 * correlated subquery so a product whose category never made it into
 * `Categories` is left NULL instead of silently taking someone else's Id.
 */
const FILL_CATEGORY_ID = `
UPDATE \`Products\` p
JOIN \`Categories\` c ON c.\`Name\` = p.\`Category\`
SET p.\`CategoryId\` = c.\`Id\`
WHERE p.\`CategoryId\` IS NULL`;

async function tableExists(table) {
  const [rows] = await sequelize.query(
    `SELECT COUNT(*) AS found FROM information_schema.TABLES
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?`,
    { replacements: [config.db.name, table] },
  );
  return Number(rows[0].found) > 0;
}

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

/**
 * The names that could not be matched, which is what the operator needs to see
 * to fix the data before re-running.
 */
async function unmatchedProducts() {
  const [rows] = await sequelize.query(
    "SELECT DISTINCT `Category` AS name FROM `Products` WHERE `CategoryId` IS NULL",
  );
  return rows.map((row) => row.name);
}

async function addCategories() {
  try {
    console.log("Connecting to database...");
    await sequelize.authenticate();
    console.log("Database connection established.");

    console.log("Creating Categories table...");
    await sequelize.query(CREATE_CATEGORIES);
    console.log("Categories table created/verified.");

    // Skipped rather than failed: a database that has not had db:setup run
    // against it yet has no Products to read from, and the empty table is
    // still a valid outcome.
    if (
      (await tableExists("Products")) &&
      (await hasColumn("Products", "Category"))
    ) {
      const [, meta] = await sequelize.query(BACKFILL_FROM_PRODUCTS);
      console.log(
        `Backfilled ${meta?.affectedRows ?? 0} categor${
          meta?.affectedRows === 1 ? "y" : "ies"
        } from existing products.`,
      );
    } else {
      console.log("Nothing to backfill from — skipping.");
    }

    const [[{ total }]] = await sequelize.query(
      "SELECT COUNT(*) AS total FROM `Categories`",
    );
    console.log(`Categories table now holds ${total} row(s).`);

    if (!(await tableExists("Products"))) {
      console.log("No Products table yet — nothing to link. Done.");
      process.exit(0);
    }

    if (await hasColumn("Products", "CategoryId")) {
      console.log("Products.CategoryId already present.");
    } else {
      await sequelize.query(
        "ALTER TABLE `Products` ADD COLUMN `CategoryId` INT DEFAULT NULL AFTER `Description`",
      );
      console.log("Added Products.CategoryId.");
    }

    // Only worth doing while the old column is still there to read from. On a
    // re-run it is already gone and every row already carries its Id.
    const stillHasOldColumn = await hasColumn("Products", "Category");

    if (stillHasOldColumn) {
      const [, meta] = await sequelize.query(FILL_CATEGORY_ID);
      console.log(
        `Linked ${meta?.affectedRows ?? 0} product(s) to a category.`,
      );

      const orphans = await unmatchedProducts();
      if (orphans.length > 0) {
        console.error(
          "\nStopping: these product categories have no matching row in " +
            "Categories, so their products cannot be linked:",
        );
        orphans.forEach((name) => console.error(`  - ${JSON.stringify(name)}`));
        console.error(
          "\nFix those products (or add the categories) and re-run. " +
            "Products.Category has NOT been dropped.",
        );
        process.exit(1);
      }
    }

    // Safe to tighten now: either every row matched above, or the table is
    // empty and there is nothing to violate the constraint.
    await sequelize.query(
      "ALTER TABLE `Products` MODIFY COLUMN `CategoryId` INT NOT NULL",
    );
    console.log("Products.CategoryId is NOT NULL.");

    // RESTRICT rather than CASCADE: deleting a category should never take
    // products down with it. The admin API refuses it with a 409 first, and
    // this is the backstop if anything reaches the database directly.
    if (await hasForeignKey("Products", "fk_products_category")) {
      console.log("Products.CategoryId foreign key already present.");
    } else {
      await sequelize.query(
        "ALTER TABLE `Products` ADD CONSTRAINT `fk_products_category` " +
          "FOREIGN KEY (`CategoryId`) REFERENCES `Categories`(`Id`) ON DELETE RESTRICT",
      );
      console.log("Added Products.CategoryId foreign key.");
    }

    if (stillHasOldColumn) {
      await sequelize.query("ALTER TABLE `Products` DROP COLUMN `Category`");
      console.log("Dropped the old Products.Category column.");
    } else {
      console.log("Products.Category already gone.");
    }

    console.log("Done.");
    process.exit(0);
  } catch (error) {
    console.error("Error adding categories table:", error.message);
    console.error(error);
    process.exit(1);
  }
}

addCategories();
