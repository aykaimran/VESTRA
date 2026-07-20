/**
 * Creates the database and its tables from the SQL below, with IF NOT EXISTS
 * throughout so it is safe to re-run. Run it before seeding.
 */

import { Sequelize } from 'sequelize';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import config from '../config/config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

//try to import logger, fallback to console if not available
let logger;
try {
  const loggerPath = path.join(__dirname, '../../../logger.js');
  const require = createRequire(import.meta.url); //gives you url of current file, so you can use it to create a require function   
  logger = require(loggerPath);
} catch (error) {
  logger = {
    info: console.log,
    error: console.error,
    warn: console.warn
  };
  console.log('logger not found, using console fallback');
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
  }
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
    \`details\` JSON DEFAULT NULL,
    \`createdAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    \`updatedAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Create Products table
CREATE TABLE IF NOT EXISTS \`Products\` (
    \`Id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`Name\` VARCHAR(255) NOT NULL,
    \`Description\` TEXT DEFAULT NULL,
    \`Category\` VARCHAR(100) NOT NULL,
    \`Price\` DECIMAL(10, 2) NOT NULL,
    \`count\` INT DEFAULT 0,
    \`details\` JSON DEFAULT NULL,
    \`createdAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    \`updatedAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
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

-- Create Orders table
CREATE TABLE IF NOT EXISTS \`Orders\` (
    \`Id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`UserId\` INT,
    \`OrderNo\` VARCHAR(100) NOT NULL UNIQUE,
    \`TotalAmount\` DECIMAL(10, 2) NOT NULL,
    \`Status\` ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded') NOT NULL,
    \`Address\` VARCHAR(255) NOT NULL,
    \`City\` VARCHAR(100) NOT NULL,
    \`State\` VARCHAR(100) NOT NULL,
    \`Postal Code\` VARCHAR(20) NOT NULL,
    \`details\` JSON DEFAULT NULL,
    \`createdAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    \`updatedAt\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (\`UserId\`) REFERENCES \`User\`(\`Id\`) ON DELETE SET NULL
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

async function setupDatabase() {
  try {
    console.log('Connecting to database...');
    await sequelize.authenticate();
    console.log('Database connection established.');

    // Create database if it doesn't exist
    const dbName = config.db.name;
    await sequelize.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    console.log(`Database '${dbName}' created/verified.`);

    // Switch to the database
    await sequelize.query(`USE \`${dbName}\``);

    console.log('Creating tables...');
    await sequelize.query(createTablesSQL);
    console.log('Tables created successfully!');   

    process.exit(0);
  } catch (error) {
    console.error('Error setting up database:', error.message);
    console.error(error);
    process.exit(1);
  }
}

setupDatabase();