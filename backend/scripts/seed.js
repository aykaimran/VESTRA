import mysql from "mysql2/promise";
import fs from "fs/promises";
import path from "path";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, "../.env") });

async function checkDatabaseExists(connection, dbName) {
  const [rows] = await connection.query("SHOW DATABASES LIKE ?", [dbName]);
  return rows.length > 0;
}

async function dropAllTables(connection) {
  console.log("Dropping existing tables...");
  await connection.query("SET FOREIGN_KEY_CHECKS = 0");
  const tables = [
    "OrderItems",
    "Orders",
    "Discounts",
    "ProductImage",
    "ProductVariants",
    "Products",
    "Categories",
    "User",
  ];
  for (const table of tables) {
    await connection.query(`DROP TABLE IF EXISTS \`${table}\``);
  }
  await connection.query("SET FOREIGN_KEY_CHECKS = 1");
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

    `CREATE INDEX idx_discount_window ON Discounts (isActive, startAt, endAt);`,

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

    `CREATE INDEX ProductId ON ProductVariants (productId);`,

    `CREATE TABLE User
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
            foreign key (userId) references User (id)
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

    `CREATE INDEX orderId ON OrderItems (orderId);`,
    `CREATE INDEX productId_idx ON OrderItems (productId);`,
    `CREATE INDEX productVariantId_idx ON OrderItems (productVariantId);`,
    `CREATE INDEX userId_idx ON Orders (userId);`,
  ];

  for (const q of queries) {
    await connection.query(q);
  }
}

async function seedCategories(connection) {
  console.log("Seeding categories...");
  const categories = ["3pc", "2pc", "unstitched", "kids", "silk"];
  for (const name of categories) {
    await connection.query("INSERT INTO Categories (name) VALUES (?)", [name]);
  }
}

async function seedUsers(connection) {
  console.log("Seeding users...");
  await connection.query(
    `INSERT INTO User (name, email, password, role) VALUES (?, ?, ?, ?)`,
    ["Admin User", "admin@example.com", "password", "admin"]
  );

  // 10 customers
  for (let i = 1; i <= 10; i++) {
    await connection.query(
      `INSERT INTO User (name, email, password, role, address, city, state, postalCode) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        `Customer ${i}`,
        `customer${i}@example.com`,
        "password",
        "customer",
        `${i} Main St`,
        "Metropolis",
        "NY",
        "10001",
      ]
    );
  }
}

async function seedProductsAndVariants(connection) {
  console.log("Seeding products and variants...");
  const rawData = await fs.readFile(path.join(__dirname, "../data/products.json"), "utf8");
  const products = JSON.parse(rawData);

  const [catRows] = await connection.query("SELECT id, name FROM Categories");
  const categoryMap = catRows.reduce((acc, row) => {
    acc[row.Name.toLowerCase()] = row.Id;
    return acc;
  }, {});

  for (const p of products) {
    const catName = p.category ? p.category.toLowerCase() : "";
    const catId = categoryMap[catName] || categoryMap["silk"];

    const [productResult] = await connection.query(
      `INSERT INTO Products (name, description, categoryId, price) VALUES (?, ?, ?, ?)`,
      [p.name, p.description, catId, p.price || 0]
    );
    const productId = productResult.insertId;

    if (p.variants && p.variants.length > 0) {
      for (const v of p.variants) {
        const imagesJson = JSON.stringify((v.images || []).map((img) => ({ imageUrl: img.key })));
        await connection.query(
          `INSERT INTO ProductVariants (productId, size, colour, stockQuantity, images) VALUES (?, ?, ?, ?, ?)`,
          [productId, v.size || null, v.color || null, v.stockQuantity || 0, imagesJson]
        );
      }
    }
  }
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
    // 1 Expired Coupon
    ["Expired Coupon", "10% off expired", "coupon", "EXPIRED10", "percentage", 10.0, null, 100, 0, past, past, 1],
    // 1 Future Scheduled Coupon
    ["Future Sale", "Flat 500 off", "coupon", "FUTURE500", "fixed", 500.0, 1000.0, 50, 0, future, null, 1],
    // 1 Active Automatic
    ["Summer Sale", "15% off everything", "automatic", null, "percentage", 15.0, null, null, 0, activeStart, future, 1],
    // 1 Active Coupon
    ["Welcome Coupon", "Flat 200 off", "coupon", "WELCOME200", "fixed", 200.0, null, 500, 0, activeStart, future, 1],
    // 1 Active Automatic with min order
    ["Bulk Buy Auto", "Flat 1000 off over 5000", "automatic", null, "fixed", 1000.0, 5000.0, null, 0, activeStart, null, 1]
  ];

  for (const d of discounts) {
    await connection.query(
      `INSERT INTO Discounts (name, description, type, code, value_type, value, min_order_amount, usage_limit, usage_count, start_at, end_at, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      d
    );
  }
}

async function seedOrders(connection) {
  console.log("Seeding orders and order items...");
  const [users] = await connection.query("SELECT Id FROM User WHERE Role = 'customer'");
  const [variants] = await connection.query("SELECT Id, ProductId FROM ProductVariants LIMIT 50");
  const [products] = await connection.query("SELECT Id, Price FROM Products");
  
  const productPriceMap = products.reduce((acc, p) => {
    acc[p.Id] = parseFloat(p.Price);
    return acc;
  }, {});

  const statuses = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'];

  for (let i = 0; i < users.length; i++) {
    const userId = users[i].Id;
    
    // Create 2-3 orders per user
    const numOrders = Math.floor(Math.random() * 2) + 2;
    for (let o = 0; o < numOrders; o++) {
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const numItems = Math.floor(Math.random() * 3) + 1;
      
      let totalAmount = 0;
      const orderItems = [];

      for (let j = 0; j < numItems; j++) {
        const v = variants[Math.floor(Math.random() * variants.length)];
        const qty = Math.floor(Math.random() * 2) + 1;
        const price = productPriceMap[v.ProductId] || 1000;
        
        totalAmount += price * qty;
        orderItems.push([v.ProductId, v.Id, qty, price]);
      }

      const [orderResult] = await connection.query(
        `INSERT INTO Orders (userId, totalAmount, status, address, city, state, postalCode, orderNo) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [userId, totalAmount, status, "123 Random St", "Metropolis", "NY", "10001", `ORD-${Date.now()}-${userId}-${o}`]
      );
      
      const orderId = orderResult.insertId;

      for (const item of orderItems) {
        await connection.query(
          `INSERT INTO OrderItems (orderId, productId, productVariantId, quantity, price) VALUES (?, ?, ?, ?, ?)`,
          [orderId, ...item]
        );
      }
    }
  }
}

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
  });

  try {
    const dbName = process.env.DB_NAME || "ecommerce";
    const exists = await checkDatabaseExists(connection, dbName);
    if (!exists) {
      console.log(`Database ${dbName} does not exist. Creating it...`);
      await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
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
  } finally {
    await connection.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main();
}

export { main as seed };
