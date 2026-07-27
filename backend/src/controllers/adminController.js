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
  SELECT p.id AS productId, p.name AS name, p.price AS price,
         p.description AS description, p.details AS details,
         p.categoryId AS categoryId, c.name AS category,
         v.id AS variantId, v.size AS size, v.colour AS colour,
         v.stockQuantity AS stock, v.images AS imagesJson
  FROM Products p
  LEFT JOIN Categories c ON c.id = p.categoryId
  LEFT JOIN ProductVariants v ON v.productId = p.id
  ORDER BY p.id, v.id
`;

const ORDERS_SQL = `
  SELECT o.id AS id, o.orderNo AS orderNo, o.totalAmount AS total, o.status AS status,
         o.createdAt AS placedAt, o.address AS address, o.city AS city, o.state AS state,
         o.postalCode AS postalCode, o.phone AS phone, o.details AS details,
         u.email AS customerEmail, u.name AS customerName,
         COUNT(oi.id) AS lineCount,
         COALESCE(SUM(oi.quantity), 0) AS unitCount
  FROM Orders o
  LEFT JOIN Users u ON u.id = o.userId
  LEFT JOIN OrderItems oi ON oi.orderId = o.id
  GROUP BY o.id, u.email, u.name
  ORDER BY o.id DESC
`;

const ORDER_ITEMS_SQL = `
  SELECT oi.orderId AS orderId, oi.id AS id, oi.quantity AS quantity, oi.price AS price,
         p.id AS productId, p.name AS name,
         v.size AS size, v.colour AS colour,
         v.images AS imagesJson
  FROM OrderItems oi
  LEFT JOIN Products p ON p.id = oi.productId
  LEFT JOIN ProductVariants v ON v.id = oi.productVariantId
  ORDER BY oi.id
`;

const VARIANT_SQL = `
  SELECT id AS id, productId AS productId, size, colour, stockQuantity AS stock
  FROM ProductVariants
  WHERE id = :id
`;

const parseImages = (imagesJson) => {
  try {
    const imgs =
      typeof imagesJson === "string"
        ? JSON.parse(imagesJson)
        : (imagesJson ?? []);
    return Array.isArray(imgs) ? imgs : [];
  } catch {
    return [];
  }
};

const firstImageUrl = (imagesJson) => {
  const imgs = parseImages(imagesJson);
  return imgs[0]?.imageUrl ?? null;
};

const groupRows = (rows) => {
  const products = new Map();
  const variants = new Map();

  for (const row of rows) {
    if (!products.has(row.productId)) {
      let details = null;
      try {
        details =
          typeof row.details === "string"
            ? JSON.parse(row.details)
            : (row.details ?? null);
      } catch {
        details = null;
      }
      products.set(row.productId, {
        id: row.productId,
        name: row.name,
        categoryId: row.categoryId,
        category: row.category,
        price: Number(row.price),
        description: row.description,
        details,
        stock: 0,
        variants: [],
      });
    }
    const product = products.get(row.productId);

    if (row.variantId && !variants.has(row.variantId)) {
      const imgs = parseImages(row.imagesJson);
      const variant = {
        id: row.variantId,
        size: row.size,
        colour: row.colour,
        stock: row.stock ?? 0,
        images: imgs.map((img, idx) => ({
          url: toAbsoluteImageUrl(img?.imageUrl),
        })),
      };
      variants.set(row.variantId, variant);
      product.variants.push(variant);
      product.stock += variant.stock;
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


export const addVariantImage = async (req, res) => {
  try {
    if (!req.file)
      return res.status(400).json({ message: "Choose an image to upload" });

    const { variantId } = req.body;

    const [variant] = await sequelize.query(
      `SELECT id, images FROM ProductVariants WHERE id = :variantId`,
      { replacements: { variantId }, type: QueryTypes.SELECT },
    );

    if (!variant) return res.status(404).json({ message: "Variant not found" });

    const imageUrl = req.file.filename;
    const currentImages = parseImages(variant.images);
    const updatedImages = [...currentImages, { imageUrl }];

    await sequelize.query(
      `UPDATE ProductVariants SET images = :images WHERE id = :variantId`,
      {
        replacements: {
          variantId,
          images: JSON.stringify(updatedImages),
        },
        type: QueryTypes.UPDATE,
      },
    );

    res.status(201).json({
      message: "Image uploaded",
      image: {
        variantId,
        url: toAbsoluteImageUrl(imageUrl),
        displayOrder: currentImages.length,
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
      `SELECT name FROM Categories WHERE id = :categoryId`,
      { replacements: { categoryId }, type: QueryTypes.SELECT },
    );
    if (!category)
      return res.status(400).json({ message: "That category does not exist" });

    const [productId] = await sequelize.query(
      `INSERT INTO Products (name, description, categoryId, price, details)
       VALUES (:name, :description, :categoryId, :price, :details)`,
      {
        replacements: {
          name,
          description: description || null,
          categoryId,
          price,
          details: req.body.details ? JSON.stringify(req.body.details) : null,
        },
        type: QueryTypes.INSERT,
      },
    );

    for (const entry of variants) {
      await sequelize.query(
        `INSERT INTO ProductVariants (productId, size, colour, stockQuantity)
         VALUES (:productId, :size, :colour, :stock)`,
        {
          replacements: {
            productId,
            size: entry.size || null,
            colour: entry.colour || null,
            stock: entry.stock ?? 0,
          },
          type: QueryTypes.INSERT,
        },
      );
    }

    const rows = await sequelize.query(
      `SELECT id, size, colour, stockQuantity AS stock
       FROM ProductVariants WHERE productId = :productId ORDER BY id`,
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
        details: req.body.details ?? null,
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
      `SELECT id FROM Products WHERE id = :id`,
      {
        replacements: { id },
        type: QueryTypes.SELECT,
      },
    );

    if (!product) return res.status(404).json({ message: "Product not found" });

    const [clash] = await sequelize.query(
      `SELECT id FROM ProductVariants
       WHERE productId = :id AND size <=> :size AND colour <=> :colour`,
      { replacements: { id, size, colour }, type: QueryTypes.SELECT },
    );

    if (clash) {
      return res.status(409).json({
        message:
          "That size and colour combination already exists on this product",
      });
    }

    const [variantId] = await sequelize.query(
      `INSERT INTO ProductVariants (productId, size, colour, stockQuantity)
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
  name: "name",
  categoryId: "categoryId",
  price: "price",
  description: "description",
  details: "details",
};

export const updateProduct = async (req, res) => {
  try {
    if (req.body.categoryId !== undefined) {
      const [category] = await sequelize.query(
        `SELECT id FROM Categories WHERE id = :categoryId`,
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
      if (field === "description") {
        replacements[field] = req.body[field] || null;
      } else if (field === "details") {
        replacements[field] = req.body[field]
          ? JSON.stringify(req.body[field])
          : null;
      } else {
        replacements[field] = req.body[field];
      }
    }

    await sequelize.query(`UPDATE Products SET ${assignments} WHERE id = :id`, {
      replacements,
      type: QueryTypes.UPDATE,
    });

    const [product] = await sequelize.query(
      `SELECT p.id AS id, p.name AS name, p.categoryId AS categoryId,
              c.name AS category, p.price AS price, p.description AS description,
              p.details AS details
       FROM Products p
       LEFT JOIN Categories c ON c.id = p.categoryId
       WHERE p.id = :id`,
      { replacements: { id: req.params.id }, type: QueryTypes.SELECT },
    );

    if (!product) return res.status(404).json({ message: "Product not found" });

    res.json({
      message: "Product updated",
      product: {
        ...product,
        price: Number(product.price),
        details: product.details
          ? typeof product.details === "string"
            ? JSON.parse(product.details)
            : product.details
          : null,
      },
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
      `SELECT p.id AS id, p.name AS name, COUNT(oi.id) AS orderedCount
       FROM Products p
       LEFT JOIN OrderItems oi ON oi.productId = p.id
       WHERE p.id = :id
       GROUP BY p.id, p.name`,
      { replacements: { id }, type: QueryTypes.SELECT },
    );

    if (!product) return res.status(404).json({ message: "Product not found" });

    const ordered = Number(product.orderedCount);
    if (ordered > 0) {
      return res.status(409).json({
        message: `${product.name} appears on ${ordered} order line${ordered === 1 ? "" : "s"} and cannot be deleted. Set its stock to zero to take it off sale.`,
      });
    }

    await sequelize.query(`DELETE FROM Products WHERE id = :id`, {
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
        image: (() => {
          const url = firstImageUrl(item.imagesJson);
          return url ? toAbsoluteImageUrl(url) : null;
        })(),
      });
    }

    res.json({
      orders: orders.map((order) => ({
        id: order.id,
        orderNo: order.orderNo,
        total: Number(order.total),
        status: order.status,
        placedAt: order.placedAt,
        customerName: order.customerName || "—",
        customerEmail: order.customerEmail ?? "(account deleted)",
        phone: order.phone || "",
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

const VOIDED = ["cancelled", "refunded"]; // their revenue not counted in stats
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
  SELECT COALESCE(SUM(o.totalAmount), 0) AS revenue, COUNT(*) AS orders
  FROM Orders o
  WHERE o.createdAt >= :start AND o.status NOT IN (:voided)
`;

const UNITS_SQL = `
  SELECT COALESCE(SUM(oi.quantity), 0) AS units
  FROM OrderItems oi
  JOIN Orders o ON o.id = oi.orderId
  WHERE o.createdAt >= :start AND o.status NOT IN (:voided)
`;

const TREND_SQL = `
  SELECT DATE_FORMAT(o.createdAt, :format) AS bucket,
         COALESCE(SUM(o.totalAmount), 0) AS revenue,
         COUNT(*) AS orders
  FROM Orders o
  WHERE o.createdAt >= :start AND o.status NOT IN (:voided)
  GROUP BY bucket
  ORDER BY bucket
`;

const CUSTOMERS_SQL = `
  SELECT COUNT(*) AS customers FROM Users WHERE role = 'customer'
`;

const RECENT_SQL = `
  SELECT o.id AS id, o.orderNo AS orderNo, o.totalAmount AS total,
         o.status AS status, o.createdAt AS placedAt,
         u.name AS customerName, u.email AS customerEmail
  FROM Orders o
  LEFT JOIN Users u ON u.id = o.userId
  WHERE o.createdAt >= :start
  ORDER BY o.createdAt DESC, o.id DESC
  LIMIT 5
`;

const BEST_SELLERS_SQL = `
  SELECT p.id AS id, p.name AS name, p.price AS price,
         COALESCE(SUM(oi.quantity), 0) AS unitsSold,
         COALESCE(SUM(oi.quantity * oi.price), 0) AS revenue
  FROM OrderItems oi
  JOIN Orders o ON o.id = oi.orderId
  JOIN Products p ON p.id = oi.productId
  WHERE o.createdAt >= :start AND o.status NOT IN (:voided)
  GROUP BY p.id, p.name, p.price
  ORDER BY unitsSold DESC, revenue DESC
  LIMIT 5
`;

const MOST_SOLD_CATEGORY_SQL = `
  SELECT c.name AS categoryName, COALESCE(SUM(oi.quantity), 0) AS unitsSold
  FROM OrderItems oi
  JOIN Orders o ON o.id = oi.orderId
  JOIN Products p ON p.id = oi.productId
  JOIN Categories c ON c.id = p.categoryId
  WHERE o.createdAt >= :start AND o.status NOT IN (:voided)
  GROUP BY c.id, c.name
  ORDER BY unitsSold DESC
  LIMIT 1
`;

const pad = (value) => String(value).padStart(2, "0");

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

    const [
      totals,
      week,
      trendRows,
      [customers],
      recent,
      bestSellers,
      [mostSoldCategory],
    ] = await Promise.all([
      windowTotals(start),
      windowTotals(weekStart),
      sequelize.query(TREND_SQL, {
        replacements: { start, voided: VOIDED, format: BUCKET_FORMAT[unit] },
        type: QueryTypes.SELECT,
      }),
      sequelize.query(CUSTOMERS_SQL, { type: QueryTypes.SELECT }),
      sequelize.query(RECENT_SQL, {
        replacements: { start },
        type: QueryTypes.SELECT,
      }),
      sequelize.query(BEST_SELLERS_SQL, {
        replacements: { start, voided: VOIDED },
        type: QueryTypes.SELECT,
      }),
      sequelize.query(MOST_SOLD_CATEGORY_SQL, {
        replacements: { start, voided: VOIDED },
        type: QueryTypes.SELECT,
      }),
    ]);

    res.json({
      range,
      bucket: unit,
      kpis: {
        revenue: totals.revenue,
        orders: totals.orders,
        avgOrderValue: totals.orders ? totals.revenue / totals.orders : 0,
        customers: Number(customers.customers),
        mostSoldCategory: mostSoldCategory?.categoryName ?? "—",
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
        customerName: order.customerName || "—",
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
      `SELECT status AS status, discountId AS discountId FROM Orders WHERE id = :id`,
      { replacements: { id }, type: QueryTypes.SELECT },
    );

    if (!order) return res.status(404).json({ message: "Order not found" });

    if (status === "cancelled" && order.status !== "cancelled") {
      // Restore variant stock
      const items = await sequelize.query(
        `SELECT productVariantId AS variantId, quantity AS quantity FROM OrderItems WHERE orderId = :id`,
        { replacements: { id }, type: QueryTypes.SELECT },
      );
      for (const item of items) {
        if (!item.variantId) continue;
        await sequelize.query(
          `UPDATE ProductVariants SET stockQuantity = stockQuantity + :quantity WHERE id = :variantId`,
          {
            replacements: {
              quantity: item.quantity,
              variantId: item.variantId,
            },
            type: QueryTypes.UPDATE,
          },
        );
      }

      // Decrement usage count of the discount
      if (order.discountId) {
        await sequelize.query(
          `UPDATE Discounts SET usageCount = GREATEST(0, usageCount - 1) WHERE id = :discountId`,
          {
            replacements: { discountId: order.discountId },
            type: QueryTypes.UPDATE,
          },
        );
      }
    }

    await sequelize.query(`UPDATE Orders SET status = :status WHERE id = :id`, {
      replacements: { id, status },
      type: QueryTypes.UPDATE,
    });

    const [updatedOrder] = await sequelize.query(
      `SELECT id AS id, orderNo AS orderNo, status AS status FROM Orders WHERE id = :id`,
      { replacements: { id }, type: QueryTypes.SELECT },
    );

    res.json({ message: "Order updated", order: updatedOrder });
  } catch (error) {
    console.error("Update order status error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const updateProductVariant = async (req, res) => {
  try {
    const { id } = req.params;
    const { size, colour, stock, images } = req.body;

    const [variant] = await sequelize.query(
      `SELECT id FROM ProductVariants WHERE id = :id`,
      { replacements: { id }, type: QueryTypes.SELECT },
    );
    if (!variant) return res.status(404).json({ message: "Variant not found" });

    const updates = [];
    const replacements = { id };

    if (size !== undefined) {
      updates.push("size = :size");
      replacements.size = size || null;
    }
    if (colour !== undefined) {
      updates.push("colour = :colour");
      replacements.colour = colour || null;
    }
    if (stock !== undefined) {
      updates.push("stockQuantity = :stock");
      replacements.stock = stock;
    }
    if (images !== undefined) {
      const cleanImages = (Array.isArray(images) ? images : []).map((img) => {
        let pathStr = img?.imageUrl || img?.url || "";
        if (/^https?:\/\//i.test(pathStr)) {
          try {
            const urlObj = new URL(pathStr);
            pathStr = urlObj.pathname;
          } catch {
            // fallback
          }
        }
        const cleanKey = pathStr
          .replace(/^\/?clothes\//i, "")
          .replace(/^\//, "")
          .trim();
        return { imageUrl: cleanKey };
      });
      updates.push("images = :images");
      replacements.images = JSON.stringify(cleanImages);
    }

    if (updates.length > 0) {
      await sequelize.query(
        `UPDATE ProductVariants SET ${updates.join(", ")} WHERE id = :id`,
        { replacements, type: QueryTypes.UPDATE },
      );
    }

    const [updated] = await sequelize.query(
      `SELECT id, productId, size, colour, stockQuantity AS stock, images FROM ProductVariants WHERE id = :id`,
      { replacements: { id }, type: QueryTypes.SELECT },
    );

    res.json({
      message: "Variant updated",
      variant: {
        ...updated,
        images: parseImages(updated.images).map((img, idx) => ({
          id: null,
          url: toAbsoluteImageUrl(img?.imageUrl),
          displayOrder: idx,
        })),
      },
    });
  } catch (error) {
    console.error("Update variant error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteProductVariant = async (req, res) => {
  try {
    const { id } = req.params;

    const [variant] = await sequelize.query(
      `SELECT id FROM ProductVariants WHERE id = :id`,
      { replacements: { id }, type: QueryTypes.SELECT },
    );
    if (!variant) return res.status(404).json({ message: "Variant not found" });

    const [ordersCount] = await sequelize.query(
      `SELECT COUNT(id) AS count FROM OrderItems WHERE productVariantId = :id`,
      { replacements: { id }, type: QueryTypes.SELECT },
    );

    if (Number(ordersCount.count) > 0) {
      return res.status(409).json({
        message:
          "This variant has orders against it and cannot be deleted. Set its stock to zero instead.",
      });
    }

    await sequelize.query(`DELETE FROM ProductVariants WHERE id = :id`, {
      replacements: { id },
      type: QueryTypes.DELETE,
    });

    res.json({ message: "Variant deleted", id: Number(id) });
  } catch (error) {
    console.error("Delete variant error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
