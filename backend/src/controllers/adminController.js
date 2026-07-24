/**
 * Admin catalogue controllers: the stock overview, stock adjustments, and image
 * uploads. Every handler here sits behind requireAuth + requireAdmin — none of
 * them re-check the role, so they must never be mounted without it.
 */

import { QueryTypes } from "sequelize";

import sequelize from "../config/db.js";
import { toAbsoluteImageUrl } from "../utils/imageUrl.js";
import config from "../config/config.js";

const OVERVIEW_SQL = `
  SELECT p.Id AS productId, p.Name AS name, p.Price AS price,
         p.Description AS description,
         p.CategoryId AS categoryId, c.Name AS category,
         v.Id AS variantId, v.size AS size, v.colour AS colour, v.StockQuantity AS stock,
         i.Id AS imageId, i.Image_url AS imageUrl, i.display_order AS displayOrder
  FROM Products p
  LEFT JOIN Categories c ON c.Id = p.CategoryId
  LEFT JOIN ProductVariants v ON v.ProductId = p.Id
  LEFT JOIN ProductImage i ON i.variantId = v.Id
  ORDER BY p.Id, v.Id, i.display_order
`;

const ORDERS_SQL = `
  SELECT o.Id AS id, o.OrderNo AS orderNo, o.TotalAmount AS total, o.Status AS status,
         o.createdAt AS placedAt, o.Address AS address, o.City AS city, o.State AS state,
         o.\`Postal Code\` AS postalCode, o.details AS details,
         u.Email AS customerEmail, u.Name AS accountName,
         COUNT(oi.Id) AS lineCount,
         COALESCE(SUM(oi.Quantity), 0) AS unitCount
  FROM Orders o
  LEFT JOIN User u ON u.Id = o.UserId
  LEFT JOIN OrderItems oi ON oi.OrderId = o.Id
  GROUP BY o.Id, u.Email, u.Name
  ORDER BY o.Id DESC
`;

const ORDER_ITEMS_SQL = `
  SELECT oi.OrderId AS orderId, oi.Id AS id, oi.Quantity AS quantity, oi.Price AS price,
         p.Id AS productId, p.Name AS name,
         v.size AS size, v.colour AS colour,
         (SELECT i.Image_url FROM ProductImage i
          WHERE i.variantId = v.Id
          ORDER BY i.display_order LIMIT 1) AS imageUrl
  FROM OrderItems oi
  LEFT JOIN Products p ON p.Id = oi.ProductId
  LEFT JOIN ProductVariants v ON v.Id = oi.VariantId
  ORDER BY oi.Id
`;

const VARIANT_SQL = `
  SELECT Id AS id, ProductId AS productId, size, colour, StockQuantity AS stock
  FROM ProductVariants
  WHERE Id = :id
`;

const SLOT_SQL = `
  SELECT v.Id AS variantId, i.Id AS imageId
  FROM ProductVariants v
  LEFT JOIN ProductImage i ON i.variantId = v.Id AND i.display_order = :displayOrder
  WHERE v.Id = :variantId
`;

const groupRows = (rows) => {
  const products = new Map();
  const variants = new Map();

  for (const row of rows) {
    if (!products.has(row.productId)) {
      products.set(row.productId, {
        id: row.productId,
        name: row.name,
        categoryId: row.categoryId,
        category: row.category,
        price: Number(row.price),
        description: row.description,
        stock: 0,
        variants: [],
      });
    }
    const product = products.get(row.productId);

    if (row.variantId && !variants.has(row.variantId)) {
      const variant = {
        id: row.variantId,
        size: row.size,
        colour: row.colour,
        stock: row.stock ?? 0,
        images: [],
      };
      variants.set(row.variantId, variant);
      product.variants.push(variant);
      product.stock += variant.stock;
    }

    if (row.imageId) {
      variants.get(row.variantId).images.push({
        id: row.imageId,
        url: toAbsoluteImageUrl(row.imageUrl),
        displayOrder: row.displayOrder,
      });
    }
  }

  return [...products.values()];
};

export const getStockOverview = async (req, res) => {
  try {
    const rows = await sequelize.query(OVERVIEW_SQL, {
      type: QueryTypes.SELECT,
    });
    res.json({ products: groupRows(rows) });
  } catch (error) {
    console.error("Fetch stock overview error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const updateVariantStock = async (req, res) => {
  try {
    const { delta, stock } = req.body;
    const { id } = req.params;
    const isDelta = delta !== undefined;

    const [, changed] = await sequelize.query(
      isDelta
        ? `UPDATE ProductVariants SET StockQuantity = StockQuantity + :delta
           WHERE Id = :id AND StockQuantity + :delta >= 0`
        : `UPDATE ProductVariants SET StockQuantity = :stock WHERE Id = :id`,
      {
        replacements: { id, delta: delta ?? null, stock: stock ?? null },
        type: QueryTypes.UPDATE,
      },
    );

    const [variant] = await sequelize.query(VARIANT_SQL, {
      replacements: { id },
      type: QueryTypes.SELECT,
    });

    if (!variant) return res.status(404).json({ message: "Variant not found" });

    if (isDelta && !changed) {
      return res.status(409).json({
        message:
          variant.stock === 0
            ? "That variant is already at zero"
            : `Only ${variant.stock} in stock`,
      });
    }

    res.json({ message: "Stock updated", variant });
  } catch (error) {
    console.error("Update stock error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const addVariantImage = async (req, res) => {
  try {
    if (!req.file)
      return res.status(400).json({ message: "Choose an image to upload" });

    const { variantId, displayOrder } = req.body;

    const [slot] = await sequelize.query(SLOT_SQL, {
      replacements: { variantId, displayOrder },
      type: QueryTypes.SELECT,
    });

    if (!slot) return res.status(404).json({ message: "Variant not found" });
    if (slot.imageId) {
      return res
        .status(409)
        .json({ message: `Position ${displayOrder} already has an image` });
    }

    const imageUrl = `${config.uploads.route}/${req.file.filename}`;
    const [imageId] = await sequelize.query(
      `INSERT INTO ProductImage (variantId, Image_url, display_order)
       VALUES (:variantId, :imageUrl, :displayOrder)`,
      {
        replacements: { variantId, imageUrl, displayOrder },
        type: QueryTypes.INSERT,
      },
    );

    res.status(201).json({
      message: "Image uploaded",
      image: {
        id: imageId,
        variantId,
        url: toAbsoluteImageUrl(imageUrl),
        displayOrder,
      },
    });
  } catch (error) {
    console.error("Upload image error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const createProduct = async (req, res) => {
  try {
    const { name, categoryId, price, description, variants } = req.body;
    const [category] = await sequelize.query(
      `SELECT Name AS name FROM Categories WHERE Id = :categoryId`,
      { replacements: { categoryId }, type: QueryTypes.SELECT },
    );
    if (!category)
      return res.status(400).json({ message: "That category does not exist" });

    const [productId] = await sequelize.query(
      `INSERT INTO Products (Name, Description, CategoryId, Price)
       VALUES (:name, :description, :categoryId, :price)`,
      {
        replacements: {
          name,
          description: description || null,
          categoryId,
          price,
        },
        type: QueryTypes.INSERT,
      },
    );

    for (const entry of variants) {
      await sequelize.query(
        `INSERT INTO ProductVariants (ProductId, size, colour, StockQuantity)
         VALUES (:productId, :size, :colour, :stock)`,
        {
          replacements: {
            productId: productId,
            size: entry.size || null,
            colour: entry.colour || null,
            stock: entry.stock ?? 0,
          },
          type: QueryTypes.INSERT,
        },
      );
    }

    const rows = await sequelize.query(
      `SELECT Id AS id, size, colour, StockQuantity AS stock
       FROM ProductVariants WHERE ProductId = :productId ORDER BY Id`,
      { replacements: { productId }, type: QueryTypes.SELECT },
    );

    res.status(201).json({
      message: "Product created",
      product: {
        id: productId,
        name,
        categoryId,
        category: category.name,
        price: Number(price),
        description: description || null,
        stock: rows.reduce((total, row) => total + row.stock, 0),
        variants: rows.map((row) => ({ ...row, images: [] })),
      },
    });
  } catch (error) {
    console.error("Create product error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const addProductVariant = async (req, res) => {
  try {
    const { id } = req.params;
    const size = req.body.size || null;
    const colour = req.body.colour || null;
    const stock = req.body.stock ?? 0;

    const [product] = await sequelize.query(
      `SELECT Id AS id FROM Products WHERE Id = :id`,
      {
        replacements: { id },
        type: QueryTypes.SELECT,
      },
    );

    if (!product) return res.status(404).json({ message: "Product not found" });

    const [clash] = await sequelize.query(
      `SELECT Id AS id FROM ProductVariants
       WHERE ProductId = :id AND size <=> :size AND colour <=> :colour`,
      { replacements: { id, size, colour }, type: QueryTypes.SELECT },
    );

    if (clash) {
      return res.status(409).json({
        message:
          "That size and colour combination already exists on this product",
      });
    }

    const [variantId] = await sequelize.query(
      `INSERT INTO ProductVariants (ProductId, size, colour, StockQuantity)
       VALUES (:id, :size, :colour, :stock)`,
      { replacements: { id, size, colour, stock }, type: QueryTypes.INSERT },
    );

    res.status(201).json({
      message: "Variant added",
      variant: {
        id: variantId,
        productId: Number(id),
        size,
        colour,
        stock,
        images: [],
      },
    });
  } catch (error) {
    console.error("Add variant error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const PRODUCT_COLUMNS = {
  name: "Name",
  categoryId: "CategoryId",
  price: "Price",
  description: "Description",
};

export const updateProduct = async (req, res) => {
  try {
    // Same reason as createProduct: without this the foreign key rejects an
    // unknown id as an unexplained 500.
    if (req.body.categoryId !== undefined) {
      const [category] = await sequelize.query(
        `SELECT Id FROM Categories WHERE Id = :categoryId`,
        {
          replacements: { categoryId: req.body.categoryId },
          type: QueryTypes.SELECT,
        },
      );
      if (!category)
        return res
          .status(400)
          .json({ message: "That category does not exist" });
    }

    const sent = Object.keys(PRODUCT_COLUMNS).filter(
      (field) => req.body[field] !== undefined,
    );
    const assignments = sent
      .map((field) => `${PRODUCT_COLUMNS[field]} = :${field}`)
      .join(", ");

    const replacements = { id: req.params.id };
    for (const field of sent) {
      replacements[field] =
        field === "description" ? req.body[field] || null : req.body[field];
    }

    await sequelize.query(`UPDATE Products SET ${assignments} WHERE Id = :id`, {
      replacements,
      type: QueryTypes.UPDATE,
    });

    const [product] = await sequelize.query(
      `SELECT p.Id AS id, p.Name AS name, p.CategoryId AS categoryId,
              c.Name AS category, p.Price AS price, p.Description AS description
       FROM Products p
       LEFT JOIN Categories c ON c.Id = p.CategoryId
       WHERE p.Id = :id`,
      { replacements: { id: req.params.id }, type: QueryTypes.SELECT },
    );

    if (!product) return res.status(404).json({ message: "Product not found" });

    res.json({
      message: "Product updated",
      product: { ...product, price: Number(product.price) },
    });
  } catch (error) {
    console.error("Update product error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const [product] = await sequelize.query(
      `SELECT p.Id AS id, p.Name AS name, COUNT(oi.Id) AS orderedCount
       FROM Products p
       LEFT JOIN OrderItems oi ON oi.ProductId = p.Id
       WHERE p.Id = :id
       GROUP BY p.Id, p.Name`,
      { replacements: { id }, type: QueryTypes.SELECT },
    );

    if (!product) return res.status(404).json({ message: "Product not found" });

    const ordered = Number(product.orderedCount);
    if (ordered > 0) {
      return res.status(409).json({
        message: `${product.name} appears on ${ordered} order line${ordered === 1 ? "" : "s"} and cannot be deleted. Set its stock to zero to take it off sale.`,
      });
    }

    await sequelize.query(`DELETE FROM Products WHERE Id = :id`, {
      replacements: { id },
      type: QueryTypes.DELETE,
    });

    res.json({ message: "Product deleted", id: Number(id) });
  } catch (error) {
    console.error("Delete product error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getOrders = async (req, res) => {
  try {
    const [orders, items] = await Promise.all([
      sequelize.query(ORDERS_SQL, { type: QueryTypes.SELECT }),
      sequelize.query(ORDER_ITEMS_SQL, { type: QueryTypes.SELECT }),
    ]);

    const byOrder = new Map();
    for (const item of items) {
      if (!byOrder.has(item.orderId)) byOrder.set(item.orderId, []);
      byOrder.get(item.orderId).push({
        id: item.id,
        productId: item.productId,
        name: item.name ?? "(product removed)",
        size: item.size,
        colour: item.colour,
        quantity: item.quantity,
        price: Number(item.price),
        image: item.imageUrl ? toAbsoluteImageUrl(item.imageUrl) : null,
      });
    }

    res.json({
      orders: orders.map((order) => ({
        id: order.id,
        orderNo: order.orderNo,
        total: Number(order.total),
        status: order.status,
        placedAt: order.placedAt,
        customerName: order.details?.name || "—",
        // The name on the account, as opposed to whatever was typed at
        // checkout. The two often differ, and the users screen searches orders
        // by this one so its "View orders" button finds them all.
        accountName: order.accountName ?? "",
        customerEmail: order.customerEmail ?? "(account deleted)",
        phone: order.details?.phone || "",
        city: order.city,
        address: [order.address, order.city, order.state, order.postalCode]
          .filter(Boolean)
          .join(", "),
        lineCount: Number(order.lineCount),
        unitCount: Number(order.unitCount),
        items: byOrder.get(order.id) ?? [],
      })),
    });
  } catch (error) {
    console.error("Fetch admin orders error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
const VOIDED = ["cancelled", "refunded"]; //their revenue not counted in stats
const RANGES = {
  today: { unit: "hour" },
  "7d": { unit: "day", days: 7 },
  "30d": { unit: "day", days: 30 },
};

const BUCKET_FORMAT = {
  hour: "%Y-%m-%d %H:00",
  day: "%Y-%m-%d",
};

const TOTALS_SQL = `
  SELECT COALESCE(SUM(o.TotalAmount), 0) AS revenue, COUNT(*) AS orders
  FROM Orders o
  WHERE o.createdAt >= :start AND o.Status NOT IN (:voided)
`;

const UNITS_SQL = `
  SELECT COALESCE(SUM(oi.Quantity), 0) AS units
  FROM OrderItems oi
  JOIN Orders o ON o.Id = oi.OrderId
  WHERE o.createdAt >= :start AND o.Status NOT IN (:voided)
`;

const TREND_SQL = `
  SELECT DATE_FORMAT(o.createdAt, :format) AS bucket,
         COALESCE(SUM(o.TotalAmount), 0) AS revenue,
         COUNT(*) AS orders
  FROM Orders o
  WHERE o.createdAt >= :start AND o.Status NOT IN (:voided)
  GROUP BY bucket
  ORDER BY bucket
`;

const CUSTOMERS_SQL = `
  SELECT COUNT(*) AS customers FROM \`User\` WHERE Role = 'customer'
`;

const RECENT_SQL = `
  SELECT o.Id AS id, o.OrderNo AS orderNo, o.TotalAmount AS total,
         o.Status AS status, o.createdAt AS placedAt, o.details AS details,
         u.Email AS customerEmail
  FROM Orders o
  LEFT JOIN \`User\` u ON u.Id = o.UserId
  WHERE o.createdAt >= :start
  ORDER BY o.createdAt DESC, o.Id DESC
  LIMIT 5
`;

const BEST_SELLERS_SQL = `
  SELECT p.Id AS id, p.Name AS name, p.Price AS price,
         COALESCE(SUM(oi.Quantity), 0) AS unitsSold,
         COALESCE(SUM(oi.Quantity * oi.Price), 0) AS revenue
  FROM OrderItems oi
  JOIN Orders o ON o.Id = oi.OrderId
  JOIN Products p ON p.Id = oi.ProductId
  WHERE o.createdAt >= :start AND o.Status NOT IN (:voided)
  GROUP BY p.Id, p.Name, p.Price
  ORDER BY unitsSold DESC, revenue DESC
  LIMIT 5
`;

const pad = (value) => String(value).padStart(2, "0"); //adds 0 to single digit numbers for formatting

const bucketKey = (date, unit) => {
  const stamp = `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
  if (unit === "day") return `${stamp}-${pad(date.getDate())}`;
  return `${stamp}-${pad(date.getDate())} ${pad(date.getHours())}:00`;
};

const advance = (date, unit) => {
  if (unit === "day") date.setDate(date.getDate() + 1);
  else date.setHours(date.getHours() + 1);
};

const startOf = (range, now) => {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  if (range === "today") return start;
  start.setDate(start.getDate() - (RANGES[range].days - 1));
  return start;
};

const fillBuckets = (rows, start, end, unit) => {
  const found = new Map(rows.map((row) => [row.bucket, row]));
  const series = [];
  const cursor = new Date(start);

  while (cursor <= end) {
    const key = bucketKey(cursor, unit);
    const row = found.get(key);
    series.push({
      bucket: key,
      revenue: Number(row?.revenue ?? 0),
      orders: Number(row?.orders ?? 0),
    });
    advance(cursor, unit);
  }

  return series;
};

const windowTotals = async (start) => {
  const replacements = { start, voided: VOIDED };
  const [[totals], [units]] = await Promise.all([
    sequelize.query(TOTALS_SQL, { replacements, type: QueryTypes.SELECT }),
    sequelize.query(UNITS_SQL, { replacements, type: QueryTypes.SELECT }),
  ]);

  return {
    revenue: Number(totals.revenue),
    orders: Number(totals.orders),
    units: Number(units.units),
  };
};

export const getStats = async (req, res) => {
  try {
    const range = req.query.range ?? "30d";
    const { unit } = RANGES[range];
    const now = new Date();
    const start = startOf(range, now);
    const weekStart = startOf("7d", now);

    const [totals, week, trendRows, [customers], recent, bestSellers] =
      await Promise.all([
        windowTotals(start), //total revenue and orders
        windowTotals(weekStart), //last 7 days revenue, orders, and units sold
        sequelize.query(TREND_SQL, {
          // dailyrevenue and orders for the trend chart
          replacements: { start, voided: VOIDED, format: BUCKET_FORMAT[unit] },
          type: QueryTypes.SELECT,
        }),
        sequelize.query(CUSTOMERS_SQL, { type: QueryTypes.SELECT }), //total customers
        sequelize.query(RECENT_SQL, {
          //last 5 orders
          replacements: { start },
          type: QueryTypes.SELECT,
        }),
        sequelize.query(BEST_SELLERS_SQL, {
          //top 5 products by units sold and revenue
          replacements: { start, voided: VOIDED },
          type: QueryTypes.SELECT,
        }),
      ]);

    res.json({
      range, //range eg. 30d
      bucket: unit, //bucket unit eg. day
      kpis: {
        revenue: totals.revenue,
        orders: totals.orders,
        avgOrderValue: totals.orders ? totals.revenue / totals.orders : 0,
        customers: Number(customers.customers),
      },
      trend: fillBuckets(trendRows, start, now, unit),
      lastSevenDays: {
        revenue: week.revenue,
        orders: week.orders,
        itemsSold: week.units,
      },
      recentOrders: recent.map((order) => ({
        id: order.id,
        orderNo: order.orderNo,
        total: Number(order.total),
        status: order.status,
        placedAt: order.placedAt,
        customerName: order.details?.name || "—",
        customerEmail: order.customerEmail ?? "(account deleted)",
      })),
      bestSellers: bestSellers.map((product) => ({
        id: product.id,
        name: product.name,
        price: Number(product.price),
        unitsSold: Number(product.unitsSold),
        revenue: Number(product.revenue),
      })),
    });
  } catch (error) {
    console.error("Fetch dashboard stats error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const [order] = await sequelize.query(
      `SELECT Status AS status, DiscountId AS discountId FROM Orders WHERE Id = :id`,
      { replacements: { id }, type: QueryTypes.SELECT }
    );

    if (!order) return res.status(404).json({ message: "Order not found" });

    if (status === "cancelled" && order.status !== "cancelled") {
      // Restore variant stock
      const items = await sequelize.query(
        `SELECT VariantId AS variantId, Quantity AS quantity FROM OrderItems WHERE OrderId = :id`,
        { replacements: { id }, type: QueryTypes.SELECT }
      );
      for (const item of items) {
        if (!item.variantId) continue;
        await sequelize.query(
          `UPDATE ProductVariants SET StockQuantity = StockQuantity + :quantity WHERE Id = :variantId`,
          { replacements: { quantity: item.quantity, variantId: item.variantId }, type: QueryTypes.UPDATE }
        );
      }

      // Decrement usage count of the discount
      if (order.discountId) {
        await sequelize.query(
          `UPDATE Discounts SET usage_count = GREATEST(0, usage_count - 1) WHERE Id = :discountId`,
          { replacements: { discountId: order.discountId }, type: QueryTypes.UPDATE }
        );
      }
    }

    await sequelize.query(`UPDATE Orders SET Status = :status WHERE Id = :id`, {
      replacements: { id, status },
      type: QueryTypes.UPDATE,
    });

    const [updatedOrder] = await sequelize.query(
      `SELECT Id AS id, OrderNo AS orderNo, Status AS status FROM Orders WHERE Id = :id`,
      { replacements: { id }, type: QueryTypes.SELECT },
    );

    res.json({ message: "Order updated", order: updatedOrder });
  } catch (error) {
    console.error("Update order status error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
