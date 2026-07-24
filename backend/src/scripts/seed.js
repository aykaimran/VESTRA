/**
 * Run this file to create all tables in the database and seed data in the tables
 * 
 */
import mysql from "mysql2/promise";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import config from "../config/config.js";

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
      "OrderItems",
      "Orders",
      "Discounts",
      "ProductVariants",
      "Products",
      "Categories",
      "Users",
    ];
    
    // Simple join without backticks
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

  const queries = [
    `CREATE TABLE Categories
    (
        id          int auto_increment primary key,
        name        varchar(100)                         not null,
        description text                                 null,
        isVisible   tinyint(1) default 1                 not null,
        createdAt   timestamp  default CURRENT_TIMESTAMP null,
        updatedAt   timestamp  default CURRENT_TIMESTAMP null on update CURRENT_TIMESTAMP,
        constraint Name unique (name)
    );`,

    `CREATE TABLE Discounts
    (
        id               int auto_increment primary key,
        name             varchar(255)                         not null,
        description      text                                 null,
        type             enum ('coupon', 'automatic')         not null,
        code             varchar(50)                          null,
        valueType       enum ('percentage', 'fixed')         not null,
        value            decimal(10, 2)                       not null,
        minOrderAmount decimal(10, 2)                       null,
        usageLimit      int                                  null,
        usageCount      int        default 0                 not null,
        startAt         datetime                             null,
        endAt           datetime                             null,
        isActive        tinyint(1) default 1                 not null,
        createdAt        timestamp  default CURRENT_TIMESTAMP null,
        updatedAt        timestamp  default CURRENT_TIMESTAMP null on update CURRENT_TIMESTAMP,
        constraint code unique (code)
    );`,
    `CREATE TABLE Products
    (
        id          int auto_increment primary key,
        name        varchar(255)   not null,
        description text           null,
        categoryId  int            not null,
        price       decimal(10, 2) not null,
        salesCount  int default 0  null,
        details     json           null,
        createdAt   timestamp  default CURRENT_TIMESTAMP null,
        updatedAt   timestamp  default CURRENT_TIMESTAMP null on update CURRENT_TIMESTAMP,
        constraint fk_products_category
            foreign key (categoryId) references Categories (id)
    );`,


    `CREATE TABLE ProductVariants
    (
        id            int auto_increment primary key,
        productId     int           null,
        size          varchar(50)   null,
        colour        varchar(50)   null,
        stockQuantity int default 0 not null,
        images        json          null,
        createdAt     timestamp  default CURRENT_TIMESTAMP null,
        updatedAt     timestamp  default CURRENT_TIMESTAMP null on update CURRENT_TIMESTAMP,
        constraint productvariants_ibfk_1
            foreign key (productId) references Products (id)
                on delete cascade
    );`,

    `CREATE TABLE Users
    (
        id            int auto_increment primary key,
        name          varchar(255)                                  not null,
        email         varchar(255)                                  not null,
        password      varchar(255)                                  null,
        phone         varchar(50)                                   null,
        address       varchar(255)                                  null,
        city          varchar(100)                                  null,
        state         varchar(100)                                  null,
        postalCode    varchar(20)                                   null,
        googleId      varchar(255)                                  null,
        role          enum ('customer', 'admin') default 'customer' not null,
        isBlocked     tinyint(1)                 default 0          not null,
        details       json                                          null,
        createdAt     timestamp  default CURRENT_TIMESTAMP null,
        updatedAt     timestamp  default CURRENT_TIMESTAMP null on update CURRENT_TIMESTAMP,
        constraint Email unique (email)
    );`,

    `CREATE TABLE Orders
    (
        id             int auto_increment primary key,
        userId         int                                                                                          null,
        discountId     int                                                                                          null,
        totalAmount    decimal(10, 2)                                                                               not null,
        discountAmount decimal(10, 2) default 0.00                                                                  not null,
        status         enum ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded') not null,
        address        varchar(255)                                                                                 not null,
        city           varchar(100)                                                                                 not null,
        state          varchar(100)                                                                                 not null,
        postalCode     varchar(20)                                                                                  not null,
        details        json                                                                                         null,
        orderNo        varchar(100)                                                                                 not null,
        createdAt      timestamp      default CURRENT_TIMESTAMP                                                     null,
        updatedAt      timestamp      default CURRENT_TIMESTAMP                                                     null on update CURRENT_TIMESTAMP,
        constraint fk_orders_discount
            foreign key (discountId) references Discounts (id)
                on delete set null,
        constraint orders_ibfk_1
            foreign key (userId) references Users (id)
                on delete set null
    );`,
    `CREATE TABLE OrderItems
    (
        id               int auto_increment primary key,
        orderId          int            not null,
        productId        int            not null,
        productVariantId int            null,
        quantity         int            not null,
        price            decimal(10, 2) not null,
        createdAt        timestamp  default CURRENT_TIMESTAMP null,
        updatedAt        timestamp  default CURRENT_TIMESTAMP null on update CURRENT_TIMESTAMP,
        constraint orderitems_ibfk_1
            foreign key (orderId) references Orders (id)
                on delete cascade,
        constraint orderitems_ibfk_2
            foreign key (productId) references Products (id),
        constraint orderitems_ibfk_3
            foreign key (productVariantId) references ProductVariants (id)
                on delete set null
    );`,

    `CREATE INDEX idx_discount_window ON Discounts (isActive, startAt, endAt);`,
    `CREATE INDEX userId_idx ON Orders (userId);`,
    `CREATE INDEX ProductId ON ProductVariants (productId);`,
    `CREATE INDEX idx_product_category ON Products (categoryId);`,
    `CREATE INDEX orderId ON OrderItems (orderId);`,
    `CREATE INDEX productId_idx ON OrderItems (productId);`,
    `CREATE INDEX productVariantId_idx ON OrderItems (productVariantId);`,
  ];

  for (const q of queries) {
    await connection.query(q);
  }
}

async function seedCategories(connection) {
  console.log("Seeding categories...");
  const categories = ["3pc", "2pc", "unstitched", "kids", "silk"];
  
  const values = categories.map(name => `('${name}')`).join(", ");
  await connection.query(`INSERT INTO Categories (name) VALUES ${values}`);
  console.log(`${categories.length} categories seeded successfully!`);
}
async function seedUsers(connection) {
  console.log("Seeding users...");
  
  // Read customers from JSON file
  const rawData = await fs.readFile(
    path.join(__dirname, "../data/customers.json"),
    "utf8"
  );
  const customers = JSON.parse(rawData);
  
  // Create admin user
  const admin = [
    "Admin User",
    "admin@example.com", 
    "Admin#12",
    "admin",
    null,
    null,
    null,
    null
  ];
  
  // Format customers for bulk insert
  const users = customers.map(c => [
    c.name,
    c.email,
    c.password,
    "customer",
    c.address || null,
    c.city || null,
    c.state || null,
    c.postalCode || null
  ]);
  
  // Add admin to the beginning
  users.unshift(admin);
  
  // Build query with placeholders
  const placeholders = users.map(() => "(?, ?, ?, ?, ?, ?, ?, ?)").join(", ");
  const flatUsers = users.flat();
  
  await connection.query(
    `INSERT INTO Users (name, email, password, role, address, city, state, postalCode) VALUES ${placeholders}`,
    flatUsers
  );
  
  console.log(` ${users.length} users seeded successfully! (1 admin + ${customers.length} customers)`);
}

async function seedProductsAndVariants(connection) {
  console.log("Seeding products and variants...");
  
  const rawData = await fs.readFile(
    path.join(__dirname, "../data/products.json"),
    "utf8"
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
      const catId = categoryMap[p.category?.toLowerCase()] || categoryMap["silk"];
      
      productData.push([
        p.name,
        p.description || null,
        catId,
        p.price || 0
      ]);

      // Store variants with their future product ID
      if (p.variants?.length > 0) {
        for (const v of p.variants) {
          variantData.push({
            productIndex: productData.length - 1,
            size: v.size || null,
            colour: v.color || null,
            stockQuantity: v.stockQuantity || 0,
            images: JSON.stringify((v.images || []).map(img => ({ imageUrl: img.key })))
          });
        }
      }
    }

    // Insert products in bulk
    if (productData.length > 0) {
      const productPlaceholders = productData.map(() => "(?, ?, ?, ?)").join(", ");
      const [result] = await connection.query(
        `INSERT INTO Products (name, description, categoryId, price) VALUES ${productPlaceholders}`,
        productData.flat()
      );
      
      const firstProductId = result.insertId;
      totalProducts += productData.length;
      
      console.log(`Batch ${Math.floor(i / BATCH_SIZE) + 1}: Inserted ${productData.length} products (IDs: ${firstProductId} - ${firstProductId + productData.length - 1})`);

      // Insert variants in bulk
      if (variantData.length > 0) {
        const variantValues = variantData.map(v => [
          firstProductId + v.productIndex,
          v.size,
          v.colour,
          v.stockQuantity,
          v.images
        ]);

        const variantPlaceholders = variantValues.map(() => "(?, ?, ?, ?, ?)").join(", ");
        await connection.query(
          `INSERT INTO ProductVariants (productId, size, colour, stockQuantity, images) VALUES ${variantPlaceholders}`,
          variantValues.flat()
        );
        
        totalVariants += variantValues.length;
        console.log(`   └─ Inserted ${variantValues.length} variants for this batch`);
      }
    }
  }

  console.log(`Seeding complete: ${totalProducts} products and ${totalVariants} variants added!`);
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
    { name: "Expired Coupon", description: "10% off expired", type: "coupon", code: "EXPIRED10", valueType: "percentage", value: 10.0, minOrderAmount: null, usageLimit: 100, usageCount: 0, startAt: past, endAt: past, isActive: 1 },
    { name: "Future Sale", description: "Flat 500 off", type: "coupon", code: "FUTURE500", valueType: "fixed", value: 500.0, minOrderAmount: 1000.0, usageLimit: 50, usageCount: 0, startAt: future, endAt: null, isActive: 1 },
    { name: "Summer Sale", description: "15% off everything", type: "automatic", code: null, valueType: "percentage", value: 15.0, minOrderAmount: null, usageLimit: null, usageCount: 0, startAt: activeStart, endAt: future, isActive: 1 },
    { name: "Welcome Coupon", description: "Flat 200 off", type: "coupon", code: "WELCOME200", valueType: "fixed", value: 200.0, minOrderAmount: null, usageLimit: 500, usageCount: 0, startAt: activeStart, endAt: future, isActive: 1 },
    { name: "Bulk Buy Auto", description: "Flat 1000 off over 5000", type: "automatic", code: null, valueType: "fixed", value: 1000.0, minOrderAmount: 5000.0, usageLimit: null, usageCount: 0, startAt: activeStart, endAt: null, isActive: 1 }
  ];

  // Convert to arrays for bulk insert
  const discountValues = discounts.map(d => [
    d.name, d.description, d.type, d.code, d.valueType, d.value,
    d.minOrderAmount, d.usageLimit, d.usageCount, d.startAt, d.endAt, d.isActive
  ]);

  // Bulk insert
  const placeholders = discountValues.map(() => "(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").join(", ");
  await connection.query(
    `INSERT INTO Discounts (name, description, type, code, valueType, value, minOrderAmount, usageLimit, usageCount, startAt, endAt, isActive) VALUES ${placeholders}`,
    discountValues.flat()
  );
  
  console.log(`${discounts.length} discounts seeded successfully!`);
}
async function seedOrders(connection) {
  console.log("Seeding orders and order items...");
  
  // Get all customers
  const [users] = await connection.query(
    "SELECT id FROM Users WHERE role = 'customer'"
  );
  
  // Get variants and products
  const [variants] = await connection.query(
    "SELECT id, productId FROM ProductVariants LIMIT 50"
  );
  const [products] = await connection.query("SELECT id, price FROM Products");
  const [discounts] = await connection.query(
    "SELECT id FROM Discounts WHERE isActive = 1 AND (startAt IS NULL OR startAt <= NOW()) AND (endAt IS NULL OR endAt >= NOW())"
  );

  // Create price map
  const productPriceMap = {};
  for (const p of products) {
    productPriceMap[p.id] = parseFloat(p.price);
  }

  const statuses = [
    "pending", "confirmed", "processing", 
    "shipped", "delivered", "cancelled", "refunded"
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
    { city: "San Jose", state: "CA", postalCode: "95101" }
  ];

  const addresses = [
    "123 Main St", "456 Oak Ave", "789 Pine Rd", "321 Elm Blvd", 
    "654 Maple Dr", "987 Cedar Ln", "147 Birch Ct", "258 Spruce Way",
    "369 Willow St", "741 Ash Ave"
  ];

  let totalOrders = 0;
  let totalOrderItems = 0;
  const orderData = [];
  const orderItemData = [];

  // Generate orders for each user
  for (const user of users) {
    const userId = user.id;
    const numOrders = Math.floor(Math.random() * 2) + 2; // 2-3 orders per user

    for (let o = 0; o < numOrders; o++) {
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const numItems = Math.floor(Math.random() * 3) + 1; // 1-3 items per order
      const location = cities[Math.floor(Math.random() * cities.length)];
      const address = addresses[Math.floor(Math.random() * addresses.length)];

      // Calculate total and prepare order items
      let totalAmount = 0;
      const items = [];

      for (let j = 0; j < numItems; j++) {
        const v = variants[Math.floor(Math.random() * variants.length)];
        const qty = Math.floor(Math.random() * 2) + 1;
        const price = productPriceMap[v.productId] || 1000;
        totalAmount += price * qty;
        items.push([v.productId, v.id, qty, price]);
      }

      // Randomly assign discount (40-50% of orders get discounts)
      let discountId = null;
      let discountAmount = 0;
      if (discounts.length > 0 && Math.random() < 0.45) { // ~45% of orders get discounts
        const randomDiscount = discounts[Math.floor(Math.random() * discounts.length)];
        discountId = randomDiscount.id;
        // Calculate discount amount (10-30% of total)
        const discountPercent = 0.1 + Math.random() * 0.2; // 10-30%
        discountAmount = Math.round(totalAmount * discountPercent * 100) / 100;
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
        null // Placeholder for orderNo
      ]);

      // Store order items with reference to order index
      for (const item of items) {
        orderItemData.push({
          orderIndex: orderData.length - 1,
          productId: item[0],
          variantId: item[1],
          quantity: item[2],
          price: item[3]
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
    const placeholders = batch.map(() => "(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").join(", ");
    
    const [result] = await connection.query(
      `INSERT INTO Orders (userId, discountId, totalAmount, discountAmount, status, address, city, state, postalCode, orderNo) VALUES ${placeholders}`,
      batch.flat()
    );

    // Map order indices to actual IDs and update order numbers
    const firstId = result.insertId;
    const updateStatements = [];
    
    for (let j = 0; j < batch.length; j++) {
      const actualOrderId = firstId + j;
      orderIdMap[i + j] = actualOrderId;
      
      // Create order number: VES-100+orderId
      const orderNo = `VES-${100 + actualOrderId}`;
      updateStatements.push(`UPDATE Orders SET orderNo = '${orderNo}' WHERE id = ${actualOrderId}`);
      
      orderCounter++;
    }
    
    // Update order numbers
    for (const update of updateStatements) {
      await connection.query(update);
    }
    
    console.log(`  └─ Batch ${Math.floor(i / ORDER_BATCH_SIZE) + 1}: Inserted ${batch.length} orders (IDs: ${firstId} - ${firstId + batch.length - 1})`);
  }

  // Bulk insert order items
  console.log(`Inserting ${totalOrderItems} order items...`);
  const ITEM_BATCH_SIZE = 50;

  for (let i = 0; i < orderItemData.length; i += ITEM_BATCH_SIZE) {
    const batch = orderItemData.slice(i, i + ITEM_BATCH_SIZE);
    const values = batch.map(item => [
      orderIdMap[item.orderIndex],
      item.productId,
      item.variantId,
      item.quantity,
      item.price
    ]);

    const placeholders = values.map(() => "(?, ?, ?, ?, ?)").join(", ");
    await connection.query(
      `INSERT INTO OrderItems (orderId, productId, productVariantId, quantity, price) VALUES ${placeholders}`,
      values.flat()
    );
    
    console.log(`  └─ Batch ${Math.floor(i / ITEM_BATCH_SIZE) + 1}: Inserted ${batch.length} order items`);
  }

  console.log(`Seeding complete: ${totalOrders} orders and ${totalOrderItems} order items added!`);
  console.log(`   └─ ${discounts.length > 0 ? 'Orders with discounts: ~' + Math.round(totalOrders * 0.45) : 'No discounts available'}`);
}

async function seedDatabase() {
  const connection = await mysql.createConnection({
    host: config.db.host,
    user: config.db.user,
    password: config.db.password,
  });

  try {
    const dbName = config.db.name;
    const exists = await checkDatabaseExists(connection, dbName);
    if (!exists) {
      console.error(` Database '${dbName}' does not exist.`);
      console.error(`Please create the database first or check your config.`);
      process.exit(1);
    }
    await connection.changeUser({ database: dbName });

    await dropAllTables(connection);
    await createTables(connection);
    await seedCategories(connection);
    await seedUsers(connection);
    await seedProductsAndVariants(connection);
    await seedDiscounts(connection);
    await seedOrders(connection);

    console.log("Database seeded successfully!");
  } catch (error) {
    console.error("Error seeding database:", error);
    throw error;
  } finally {
    await connection.end();
  }
}

seedDatabase();
