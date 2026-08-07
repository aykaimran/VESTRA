/**
 * Run this file to create all tables in the database and seed data in the tables
 *
 */
import mysql from "mysql2/promise";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import bcrypt from "bcryptjs";
import config from "../config/config.js";

const SALT_ROUNDS = 10;

const FEATURE_TAGS = [
  "New Arrival",
  "Best Seller",
  "Trending Now",
  "Premium Quality",
  "Luxe Collection",
  "Breathable Cotton",
  "Festive Wear",
  "Formal Fit",
  "Casual Comfort",
  "Handcrafted Embroidery",
  "Limited Edition",
  "Summer Essential",
];

const getRandomTags = () => {
  const count = Math.floor(Math.random() * 3) + 2; // 2, 3, or 4
  const tags = [];
  for (let i = 0; i < count; i++) {
    const randomIndex = Math.floor(Math.random() * FEATURE_TAGS.length);
    tags.push(FEATURE_TAGS[randomIndex]);
  }
  return tags;
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function checkDatabaseExists(connection, dbName) {
  const [rows] = await connection.query("SHOW DATABASES LIKE ?", [dbName]);
  return rows.length > 0;
}

async function dropAllTables(connection) {
  console.log("Dropping existing tables...");

  try {
    await connection.query("SET FOREIGN_KEY_CHECKS = 0");
    const tables = [
      "Reviews",
      "OrderItems",
      "Orders",
      "Discounts",
      "ProductVariants",
      "Products",
      "Categories",
      "Users",
    ];
    const dropQuery = `DROP TABLE IF EXISTS ${tables.join(", ")}`;
    await connection.query(dropQuery);

    console.log("All tables dropped successfully!");
  } catch (error) {
    console.error("Error dropping tables:", error);
    throw error;
  } finally {
    await connection.query("SET FOREIGN_KEY_CHECKS = 1");
    console.log("Foreign key checks re-enabled.");
  }
}
async function createTables(connection) {
  console.log("Creating tables...");

  const createTablesSQL = `
    CREATE TABLE IF NOT EXISTS Categories
    (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        name        VARCHAR(100) NOT NULL,
        description TEXT NULL,
        isVisible   TINYINT(1) DEFAULT 1 NOT NULL,
        createdAt   TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL,
        updatedAt   TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT Name UNIQUE (name)
    );

    CREATE TABLE IF NOT EXISTS Discounts
    (
        id               INT AUTO_INCREMENT PRIMARY KEY,
        name             VARCHAR(255) NOT NULL,
        description      TEXT NULL,
        type             ENUM('coupon', 'automatic') NOT NULL,
        code             VARCHAR(50) NULL,
        valueType        ENUM('percentage', 'fixed') NOT NULL,
        value            DECIMAL(10, 2) NOT NULL,
        minOrderAmount   DECIMAL(10, 2) NULL,
        usageLimit       INT NULL,
        usageCount       INT DEFAULT 0 NOT NULL,
        startAt          DATETIME NULL,
        endAt            DATETIME NULL,
        isActive         TINYINT(1) DEFAULT 1 NOT NULL,
        createdAt        TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL,
        updatedAt        TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT code UNIQUE (code)
    );

    CREATE TABLE IF NOT EXISTS Products
    (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        code        VARCHAR(20) NOT NULL,
        name        VARCHAR(255) NOT NULL,
        description TEXT NULL,
        categoryId  INT NOT NULL,
        price       DECIMAL(10, 2) NOT NULL,
        salesCount  INT DEFAULT 0 NULL,
        details     JSON NULL,
        createdAt   TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL,
        updatedAt   TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_products_category FOREIGN KEY (categoryId) REFERENCES Categories(id),
        CONSTRAINT uq_products_code UNIQUE (code)
    );

    CREATE TABLE IF NOT EXISTS ProductVariants
    (
        id            INT AUTO_INCREMENT PRIMARY KEY,
        productId     INT NULL,
        size          VARCHAR(50) NULL,
        colour        VARCHAR(50) NULL,
        stockQuantity INT DEFAULT 0 NOT NULL,
        images        JSON NULL,
        createdAt     TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL,
        updatedAt     TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_variants_product FOREIGN KEY (productId) REFERENCES Products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Users
    (
        id            INT AUTO_INCREMENT PRIMARY KEY,
        name          VARCHAR(255) NOT NULL,
        email         VARCHAR(255) NOT NULL,
        password      VARCHAR(255) NULL,
        phone         VARCHAR(50) NULL,
        address       VARCHAR(255) NULL,
        city          VARCHAR(100) NULL,
        state         VARCHAR(100) NULL,
        postalCode    VARCHAR(20) NULL,
        googleId      VARCHAR(255) NULL UNIQUE,
        role          ENUM('customer', 'admin') DEFAULT 'customer' NOT NULL,
        isBlocked     TINYINT(1) DEFAULT 0 NOT NULL,
        details       JSON NULL,
        lastOrderDate TIMESTAMP NULL,
        resetSecret       VARCHAR(255) NULL,
        resetSecretExpiry DATETIME NULL,
        isSecretUsed      TINYINT(1) DEFAULT 0 NOT NULL,
        createdAt     TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL,
        updatedAt     TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT Email UNIQUE (email)
    );

    CREATE TABLE IF NOT EXISTS Orders
    (
        id             INT AUTO_INCREMENT PRIMARY KEY,
        userId         INT NULL,
        discountId     INT NULL,
        totalAmount    DECIMAL(10, 2) NOT NULL,
        discountAmount DECIMAL(10, 2) DEFAULT 0.00 NOT NULL,
        status         ENUM('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded') NOT NULL,
        address        VARCHAR(255) NOT NULL,
        city           VARCHAR(100) NOT NULL,
        state          VARCHAR(100) NOT NULL,
        postalCode     VARCHAR(20) NOT NULL,
        name           VARCHAR(255) NOT NULL,
        phone          VARCHAR(50) NOT NULL,
        details        JSON NULL,
        orderNo        VARCHAR(100) NULL,
        createdAt      TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL,
        updatedAt      TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_orders_user FOREIGN KEY (userId) REFERENCES Users(id) ON DELETE SET NULL,
        CONSTRAINT fk_orders_discount FOREIGN KEY (discountId) REFERENCES Discounts(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS OrderItems
    (
        id               INT AUTO_INCREMENT PRIMARY KEY,
        orderId          INT NOT NULL,
        productId        INT NOT NULL,
        productVariantId INT NULL,
        quantity         INT NOT NULL,
        price            DECIMAL(10, 2) NOT NULL,
        createdAt        TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL,
        updatedAt        TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_orderitems_order FOREIGN KEY (orderId) REFERENCES Orders(id) ON DELETE CASCADE,
        CONSTRAINT fk_orderitems_product FOREIGN KEY (productId) REFERENCES Products(id),
        CONSTRAINT fk_orderitems_variant FOREIGN KEY (productVariantId) REFERENCES ProductVariants(id) ON DELETE SET NULL
    );
    CREATE TABLE IF NOT EXISTS Reviews
(
    id          INT AUTO_INCREMENT PRIMARY KEY,
    orderId     INT NOT NULL,
    userId      INT NOT NULL,
    productId   INT NOT NULL,
    rating      TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    isDeleted   TINYINT(1) DEFAULT 0 NOT NULL,
    details     JSON NOT NULL,
    createdAt   TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL,
    updatedAt   TIMESTAMP DEFAULT CURRENT_TIMESTAMP NULL ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_reviews_order FOREIGN KEY (orderId) REFERENCES Orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_reviews_user FOREIGN KEY (userId) REFERENCES Users(id) ON DELETE CASCADE,
    CONSTRAINT fk_reviews_product FOREIGN KEY (productId) REFERENCES Products(id) ON DELETE CASCADE
);

CREATE INDEX idx_reviews_order ON Reviews(orderId);
CREATE INDEX idx_reviews_user ON Reviews(userId);
CREATE INDEX idx_reviews_product ON Reviews(productId);
CREATE INDEX idx_reviews_created ON Reviews(createdAt);
    CREATE INDEX idx_discount_window ON Discounts (isActive, startAt, endAt);
    CREATE INDEX idx_orders_user ON Orders (userId);
    CREATE INDEX idx_variants_product ON ProductVariants (productId);
    CREATE INDEX idx_products_category ON Products (categoryId);
    CREATE INDEX idx_products_code ON Products (code);
    CREATE INDEX idx_orderitems_order ON OrderItems (orderId);
    CREATE INDEX idx_orderitems_product ON OrderItems (productId);
    CREATE INDEX idx_orderitems_variant ON OrderItems (productVariantId);
  `;

  try {
    await connection.query(createTablesSQL);
    console.log("Tables and indexes created successfully!");
  } catch (error) {
    console.error("Error creating tables:", error.message);
    throw error;
  }
}

async function seedCategories(connection) {
  console.log("Seeding categories...");
  const categories = [
    {
      name: "3pc",
      description:
        "Complete three-piece suits featuring a shirt, trousers, and dupatta. Ideal for formal occasions, weddings, and festive gatherings.",
    },
    {
      name: "2pc",
      description:
        "Elegant two-piece coordinates comprising a shirt and trousers. Versatile enough for both casual outings and semi-formal events.",
    },
    {
      name: "unstitched",
      description:
        "Premium fabric sets sold as ready-to-cut lengths so you can tailor every piece to your exact measurements and personal style.",
    },
    {
      name: "kids",
      description:
        "Vibrant, comfortable ensembles designed for children. Crafted from soft, durable fabrics that move with little ones all day long.",
    },
    {
      name: "silk",
      description:
        "Luxurious pure-silk and silk-blend collections that drape beautifully. Perfect for bridal wear, formal evenings, and special celebrations.",
    },
  ];

  const values = categories
    .map((c) => `('${c.name}', '${c.description}')`)
    .join(", ");
  await connection.query(
    `INSERT INTO Categories (name, description) VALUES ${values}`,
  );
  console.log(`${categories.length} categories seeded successfully!`);
}
async function seedUsers(connection) {
  console.log("Seeding users...");

  // Read customers from JSON file
  const rawData = await fs.readFile(
    path.join(__dirname, "../../data/customers.json"),
    "utf8",
  );
  const customers = JSON.parse(rawData);

  console.log("  Hashing passwords...");
  const adminHash = await bcrypt.hash("Admin#12", SALT_ROUNDS);

  // Admin user with phone as null
  const admin = [
    "Admin User",
    "admin@example.com",
    adminHash,
    "admin",
    null, // phone
    null, // address
    null, // city
    null, // state
    null, // postalCode
  ];

  // Map customers with phone included
  const users = await Promise.all(
    customers.map(async (c) => [
      c.name,
      c.email,
      await bcrypt.hash(c.password, SALT_ROUNDS),
      "customer",
      c.phone || null,
      c.address || null,
      c.city || null,
      c.state || null,
      c.postalCode || null,
    ]),
  );

  // Add admin to the beginning
  users.unshift(admin);

  // Build query with 9 placeholders
  const placeholders = users
    .map(() => "(?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .join(", ");
  const flatUsers = users.flat();

  // Insert with phone column
  await connection.query(
    `INSERT INTO Users (name, email, password, role, phone, address, city, state, postalCode) VALUES ${placeholders}`,
    flatUsers,
  );

  console.log(
    `${users.length} users seeded successfully! (1 admin + ${customers.length} customers)`,
  );
}

async function seedProductsAndVariants(connection) {
  console.log("Seeding products and variants...");

  const rawData = await fs.readFile(
    path.join(__dirname, "../../data/products.json"),
    "utf8",
  );
  const products = JSON.parse(rawData);

  // Get category mapping
  const [catRows] = await connection.query("SELECT id, name FROM Categories");
  const categoryMap = {};
  for (const row of catRows) {
    categoryMap[row.name.toLowerCase()] = row.id;
  }

  const BATCH_SIZE = 10;
  let totalProducts = 0;
  let totalVariants = 0;

  for (let i = 0; i < products.length; i += BATCH_SIZE) {
    const batch = products.slice(i, i + BATCH_SIZE);
    const productData = [];
    const variantData = [];

    // Prepare batch data
    for (const p of batch) {
      const catId =
        categoryMap[p.category?.toLowerCase()] || categoryMap["silk"];
      const details = JSON.stringify({ tags: getRandomTags() });
      const code = p.code || null;

      productData.push([
        code,
        p.name,
        p.description || null,
        catId,
        p.price || 0,
        details,
      ]);

      // Store variants with their future product ID
      if (p.variants?.length > 0) {
        for (const v of p.variants) {
          variantData.push({
            productIndex: productData.length - 1,
            size: v.size || null,
            colour: v.color || null,
            stockQuantity: v.stockQuantity || 0,
            images: JSON.stringify(
              (v.images || []).map((img) => {
                const cleanKey = (img.key || "")
                  .replace(/^\/?(api\/)?clothes\//i, "")
                  .replace(/^\//, "")
                  .trim();
                return { imageUrl: cleanKey };
              }),
            ),
          });
        }
      }
    }

    // Insert products in bulk
    if (productData.length > 0) {
      const productPlaceholders = productData
        .map(() => "(?, ?, ?, ?, ?, ?)")
        .join(", ");
      const [result] = await connection.query(
        `INSERT INTO Products (code, name, description, categoryId, price, details) VALUES ${productPlaceholders}`,
        productData.flat(),
      );

      const firstProductId = result.insertId;
      totalProducts += productData.length;

      console.log(
        `Batch ${Math.floor(i / BATCH_SIZE) + 1}: Inserted ${productData.length} products (IDs: ${firstProductId} - ${firstProductId + productData.length - 1})`,
      );

      // Insert variants in bulk
      if (variantData.length > 0) {
        const variantValues = variantData.map((v) => [
          firstProductId + v.productIndex,
          v.size,
          v.colour,
          v.stockQuantity,
          v.images,
        ]);

        const variantPlaceholders = variantValues
          .map(() => "(?, ?, ?, ?, ?)")
          .join(", ");
        await connection.query(
          `INSERT INTO ProductVariants (productId, size, colour, stockQuantity, images) VALUES ${variantPlaceholders}`,
          variantValues.flat(),
        );

        totalVariants += variantValues.length;
        console.log(
          `   └─ Inserted ${variantValues.length} variants for this batch`,
        );
      }
    }
  }

  console.log(
    `Seeding complete: ${totalProducts} products and ${totalVariants} variants added!`,
  );
}

async function seedDiscounts(connection) {
  console.log("Seeding discounts...");

  const now = new Date();
  const past = new Date(now);
  past.setDate(past.getDate() - 10);

  const future = new Date(now);
  future.setDate(future.getDate() + 10);

  const activeStart = new Date(now);
  activeStart.setDate(activeStart.getDate() - 2);

  const discounts = [
    {
      name: "Expired Coupon",
      description: "10% off expired",
      type: "coupon",
      code: "EXPIRED10",
      valueType: "percentage",
      value: 10.0,
      minOrderAmount: null,
      usageLimit: 100,
      usageCount: 0,
      startAt: past,
      endAt: past,
      isActive: 1,
    },
    {
      name: "Future Sale",
      description: "Flat 500 off",
      type: "coupon",
      code: "FUTURE500",
      valueType: "fixed",
      value: 500.0,
      minOrderAmount: 1000.0,
      usageLimit: 50,
      usageCount: 0,
      startAt: future,
      endAt: null,
      isActive: 1,
    },
    {
      name: "Summer Sale",
      description: "15% off everything",
      type: "automatic",
      code: null,
      valueType: "percentage",
      value: 15.0,
      minOrderAmount: null,
      usageLimit: null,
      usageCount: 0,
      startAt: activeStart,
      endAt: future,
      isActive: 1,
    },
    {
      name: "Welcome Coupon",
      description: "Flat 200 off",
      type: "coupon",
      code: "WELCOME200",
      valueType: "fixed",
      value: 200.0,
      minOrderAmount: null,
      usageLimit: 500,
      usageCount: 0,
      startAt: activeStart,
      endAt: future,
      isActive: 1,
    },
    {
      name: "Bulk Buy Auto",
      description: "Flat 1000 off over 5000",
      type: "automatic",
      code: null,
      valueType: "fixed",
      value: 1000.0,
      minOrderAmount: 5000.0,
      usageLimit: null,
      usageCount: 0,
      startAt: activeStart,
      endAt: null,
      isActive: 1,
    },
  ];

  // Convert to arrays for bulk insert
  const discountValues = discounts.map((d) => [
    d.name,
    d.description,
    d.type,
    d.code,
    d.valueType,
    d.value,
    d.minOrderAmount,
    d.usageLimit,
    d.usageCount,
    d.startAt,
    d.endAt,
    d.isActive,
  ]);

  // Bulk insert
  const placeholders = discountValues
    .map(() => "(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .join(", ");
  await connection.query(
    `INSERT INTO Discounts (name, description, type, code, valueType, value, minOrderAmount, usageLimit, usageCount, startAt, endAt, isActive) VALUES ${placeholders}`,
    discountValues.flat(),
  );

  console.log(`${discounts.length} discounts seeded successfully!`);
}
async function seedOrders(connection) {
  console.log("Seeding orders and order items...");

  const discountUsage = {};

  // Get all customers (including name, email and phone)
  const [users] = await connection.query(
    "SELECT id, name, email, phone FROM Users WHERE role = 'customer'",
  );

  // Get variants and products
  const [variants] = await connection.query(
    "SELECT id, productId FROM ProductVariants LIMIT 50",
  );
  const [products] = await connection.query("SELECT id, price FROM Products");
  const [discounts] = await connection.query(
    "SELECT id FROM Discounts WHERE isActive = 1 AND (startAt IS NULL OR startAt <= NOW()) AND (endAt IS NULL OR endAt >= NOW())",
  );

  // Read reviews to align customer orders with reviews
  const rawReviews = await fs.readFile(
    path.join(__dirname, "../../data/reviews.json"),
    "utf8",
  );
  const reviews = JSON.parse(rawReviews);

  const reviewsByUser = {};
  for (const r of reviews) {
    if (!reviewsByUser[r.email]) {
      reviewsByUser[r.email] = [];
    }
    reviewsByUser[r.email].push(r.productName);
  }

  const [dbProducts] = await connection.query("SELECT id, name FROM Products");
  const productByName = {};
  for (const p of dbProducts) {
    productByName[p.name] = p.id;
  }

  const [allVariants] = await connection.query(
    "SELECT id, productId FROM ProductVariants",
  );
  const variantsByProduct = {};
  for (const v of allVariants) {
    if (!variantsByProduct[v.productId]) {
      variantsByProduct[v.productId] = [];
    }
    variantsByProduct[v.productId].push(v.id);
  }

  // Create price map
  const productPriceMap = {};
  for (const p of products) {
    productPriceMap[p.id] = parseFloat(p.price);
  }

  const statuses = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "refunded",
  ];

  // Cities and addresses for variety
  const cities = [
    { city: "New York", state: "NY", postalCode: "10001" },
    { city: "Los Angeles", state: "CA", postalCode: "90001" },
    { city: "Chicago", state: "IL", postalCode: "60601" },
    { city: "Houston", state: "TX", postalCode: "77001" },
    { city: "Phoenix", state: "AZ", postalCode: "85001" },
    { city: "Philadelphia", state: "PA", postalCode: "19101" },
    { city: "San Antonio", state: "TX", postalCode: "78201" },
    { city: "San Diego", state: "CA", postalCode: "92101" },
    { city: "Dallas", state: "TX", postalCode: "75201" },
    { city: "San Jose", state: "CA", postalCode: "95101" },
  ];

  const addresses = [
    "123 Main St",
    "456 Oak Ave",
    "789 Pine Rd",
    "321 Elm Blvd",
    "654 Maple Dr",
    "987 Cedar Ln",
    "147 Birch Ct",
    "258 Spruce Way",
    "369 Willow St",
    "741 Ash Ave",
  ];

  let totalOrders = 0;
  let totalOrderItems = 0;
  const orderData = [];
  const orderItemData = [];

  // Generate orders for each user
  for (const user of users) {
    const userId = user.id;
    const numOrders = Math.floor(Math.random() * 2) + 2; // 2-3 orders per user
    const reviewedProducts = reviewsByUser[user.email] || [];

    for (let o = 0; o < numOrders; o++) {
      let status = statuses[Math.floor(Math.random() * statuses.length)];
      if (o === 0 && reviewedProducts.length > 0) {
        status = "delivered";
      }

      const numItems = Math.floor(Math.random() * 3) + 1; // 1-3 items per order
      const location = cities[Math.floor(Math.random() * cities.length)];
      const address = addresses[Math.floor(Math.random() * addresses.length)];

      // Calculate total and prepare order items
      let totalAmount = 0;
      const items = [];

      if (o === 0 && reviewedProducts.length > 0) {
        for (const prodName of reviewedProducts) {
          const prodId = productByName[prodName];
          if (prodId) {
            const vIds = variantsByProduct[prodId] || [];
            const vId = vIds[0] || 1;
            const qty = 1;
            const price = productPriceMap[prodId] || 1000;
            totalAmount += price * qty;
            items.push([prodId, vId, qty, price]);
          }
        }
      }

      // Fill in remaining items randomly if needed
      const remainingItemsCount = Math.max(0, numItems - items.length);
      for (
        let j = 0;
        j < (items.length === 0 ? numItems : remainingItemsCount);
        j++
      ) {
        const v = variants[Math.floor(Math.random() * variants.length)];
        // Avoid duplicate product in the same order
        if (items.some((item) => item[0] === v.productId)) continue;
        const qty = Math.floor(Math.random() * 2) + 1;
        const price = productPriceMap[v.productId] || 1000;
        totalAmount += price * qty;
        items.push([v.productId, v.id, qty, price]);
      }

      // Randomly assign discount (40-50% of orders get discounts)
      let discountId = null;
      let discountAmount = 0;
      if (discounts.length > 0 && Math.random() < 0.45) {
        // ~45% of orders get discounts
        const randomDiscount =
          discounts[Math.floor(Math.random() * discounts.length)];
        discountId = randomDiscount.id;
        // Calculate discount amount (10-30% of total)
        const discountPercent = 0.1 + Math.random() * 0.2; // 10-30%
        discountAmount = Math.round(totalAmount * discountPercent * 100) / 100;

        discountUsage[discountId] = (discountUsage[discountId] || 0) + 1;
      }

      // Store order data (will insert in bulk later)
      // Using a placeholder for orderNo - we'll update it after getting the ID
      orderData.push([
        userId,
        discountId,
        totalAmount,
        discountAmount,
        status,
        address,
        location.city,
        location.state,
        location.postalCode,
        null, // Placeholder for orderNo
        user.name || "",
        user.phone || "",
        null, // details JSON column (empty)
      ]);

      // Store order items with reference to order index
      for (const item of items) {
        orderItemData.push({
          orderIndex: orderData.length - 1,
          productId: item[0],
          variantId: item[1],
          quantity: item[2],
          price: item[3],
        });
      }

      totalOrders++;
      totalOrderItems += items.length;
    }
  }

  // Bulk insert orders in batches
  console.log(`Inserting ${totalOrders} orders...`);
  const ORDER_BATCH_SIZE = 20;
  let orderIdMap = {};
  let orderCounter = 0;

  for (let i = 0; i < orderData.length; i += ORDER_BATCH_SIZE) {
    const batch = orderData.slice(i, i + ORDER_BATCH_SIZE);
    const placeholders = batch
      .map(() => "(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .join(", ");

    const [result] = await connection.query(
      `INSERT INTO Orders (userId, discountId, totalAmount, discountAmount, status, address, city, state, postalCode, orderNo, name, phone, details) VALUES ${placeholders}`,
      batch.flat(),
    );

    // Map order indices to actual IDs and update order numbers
    const firstId = result.insertId;
    const updateStatements = [];

    for (let j = 0; j < batch.length; j++) {
      const actualOrderId = firstId + j;
      orderIdMap[i + j] = actualOrderId;

      // Create order number: VES-100+orderId
      const orderNo = `VES-${100 + actualOrderId}`;
      updateStatements.push(
        `UPDATE Orders SET orderNo = '${orderNo}' WHERE id = ${actualOrderId}`,
      );

      orderCounter++;
    }

    // Update order numbers
    for (const update of updateStatements) {
      await connection.query(update);
    }

    console.log(
      `  └─ Batch ${Math.floor(i / ORDER_BATCH_SIZE) + 1}: Inserted ${batch.length} orders (IDs: ${firstId} - ${firstId + batch.length - 1})`,
    );
  }

  // Bulk insert order items
  console.log(`Inserting ${totalOrderItems} order items...`);
  const ITEM_BATCH_SIZE = 50;

  for (let i = 0; i < orderItemData.length; i += ITEM_BATCH_SIZE) {
    const batch = orderItemData.slice(i, i + ITEM_BATCH_SIZE);
    const values = batch.map((item) => [
      orderIdMap[item.orderIndex],
      item.productId,
      item.variantId,
      item.quantity,
      item.price,
    ]);

    const placeholders = values.map(() => "(?, ?, ?, ?, ?)").join(", ");
    await connection.query(
      `INSERT INTO OrderItems (orderId, productId, productVariantId, quantity, price) VALUES ${placeholders}`,
      values.flat(),
    );

    console.log(
      `  └─ Batch ${Math.floor(i / ITEM_BATCH_SIZE) + 1}: Inserted ${batch.length} order items`,
    );
  }

  // Update usageCount in Discounts table
  for (const [id, count] of Object.entries(discountUsage)) {
    await connection.query(`UPDATE Discounts SET usageCount = ? WHERE id = ?`, [
      count,
      id,
    ]);
  }

  console.log(
    `Seeding complete: ${totalOrders} orders and ${totalOrderItems} order items added!`,
  );
  console.log(
    `   └─ ${discounts.length > 0 ? "Orders with discounts: ~" + Math.round(totalOrders * 0.45) : "No discounts available"}`,
  );
}
// Add this function to get product ID by name
async function getProductIdByName(connection, productName) {
  const [rows] = await connection.query(
    "SELECT id FROM Products WHERE name LIKE ?",
    [`%${productName}%`],
  );
  return rows[0]?.id || null;
}

// Add this function to get user ID by email
async function getUserIdByEmail(connection, email) {
  const [rows] = await connection.query(
    "SELECT id FROM Users WHERE email = ?",
    [email],
  );
  return rows[0]?.id || null;
}
async function seedReviews(connection) {
  console.log("Seeding reviews...");

  const rawData = await fs.readFile(
    path.join(__dirname, "../../data/reviews.json"),
    "utf8",
  );
  const reviews = JSON.parse(rawData);

  const [orders] = await connection.query(
    "SELECT id, userId FROM Orders WHERE status = 'delivered'",
  );

  const reviewRows = [];

  for (const review of reviews) {
    const productId = await getProductIdByName(connection, review.productName);
    const userId = await getUserIdByEmail(connection, review.email);

    if (!productId || !userId) {
      console.log(
        `Skipping: Product "${review.productName}" or user "${review.email}" not found`,
      );
      continue;
    }

    const [orderRows] = await connection.query(
      `SELECT o.id FROM Orders o
       JOIN OrderItems oi ON oi.orderId = o.id
       WHERE o.userId = ? AND oi.productId = ? AND o.status = 'delivered'
       LIMIT 1`,
      [userId, productId],
    );
    const orderId =
      orderRows[0]?.id ||
      orders.find((o) => o.userId === userId)?.id ||
      orders[0]?.id ||
      1;

    // Fetch images from the ProductVariants of this product
    const [variants] = await connection.query(
      "SELECT images FROM ProductVariants WHERE productId = ?",
      [productId],
    );

    const imageUrls = [];
    for (const v of variants) {
      if (v.images) {
        let parsed = [];
        if (typeof v.images === "string") {
          try {
            parsed = JSON.parse(v.images);
          } catch (e) {}
        } else {
          parsed = v.images;
        }
        if (Array.isArray(parsed)) {
          for (const img of parsed) {
            const url = img.imageUrl || img.url;
            if (url) imageUrls.push(url);
          }
        }
      }
    }

    const uniqueImages = [...new Set(imageUrls)];
    const maxCount = Math.min(3, uniqueImages.length);
    const count = Math.floor(Math.random() * (maxCount + 1));
    const selectedImages = [];
    if (count > 0 && uniqueImages.length > 0) {
      const shuffled = [...uniqueImages].sort(() => 0.5 - Math.random());
      selectedImages.push(...shuffled.slice(0, count));
    }

    const details = JSON.stringify({
      title: review.title,
      description: review.description,
      images: selectedImages,
    });

    reviewRows.push([
      orderId,
      userId,
      productId,
      review.rating,
      0, // isDeleted
      details,
    ]);
  }

  if (reviewRows.length === 0) {
    console.log("No reviews to seed.");
    return;
  }

  // Bulk insert all reviews at once
  const placeholders = reviewRows.map(() => "(?, ?, ?, ?, ?, ?)").join(", ");
  await connection.query(
    `INSERT INTO Reviews (orderId, userId, productId, rating, isDeleted, details)
     VALUES ${placeholders}`,
    reviewRows.flat(),
  );

  console.log(`${reviewRows.length} reviews seeded successfully!`);
}

async function seedDatabase() {
  try {
    // If the database doesn't exist, MySQL throws an error
    const connection = await mysql.createConnection({
      host: config.db.host,
      user: config.db.user,
      password: config.db.password,
      database: config.db.name,
      multipleStatements: true,
    });

    console.log(`Connected to database '${config.db.name}'`);

    await dropAllTables(connection);
    await createTables(connection);
    await seedCategories(connection);
    await seedUsers(connection);
    await seedProductsAndVariants(connection);
    await seedDiscounts(connection);
    await seedOrders(connection);
    await seedReviews(connection);

    console.log("Updating lastOrderDate on seeded users...");
    await connection.query(`
      UPDATE Users u
      JOIN (
        SELECT userId, MAX(createdAt) AS maxDate
        FROM Orders
        GROUP BY userId
      ) o ON u.id = o.userId
      SET u.lastOrderDate = o.maxDate
    `);

    console.log("Database seeded successfully!");

    await connection.end();
  } catch (error) {
    console.error("Error seeding database:", error);

    // Check if the error is about database not existing
    if (error.code === "ER_BAD_DB_ERROR") {
      console.error(`Database '${config.db.name}' does not exist.`);
      console.error(`Please create the database first.`);
      console.error(`Run: CREATE DATABASE ${config.db.name};`);
    }
    throw error;
  }
}

seedDatabase();
