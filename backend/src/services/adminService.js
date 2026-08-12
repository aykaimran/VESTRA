/**
 * Admin service layer containing database logic for inventory updates, product
 * creation, order status modifications, and analytics retrieval.
 */

import { QueryTypes } from "sequelize";
import sequelize from "../config/db.js";
import { toAbsoluteImageUrl } from "../utils/imageUrl.js";
import { throwError } from "./errorService.js";
import { VOIDED_STATUSES, TIME_FILTERS } from "../constants/index.js";
import {
  createProduct as makeProduct,
  updateProduct as recreateProduct,
} from "./knowledgeService.js";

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

const addVariantImage = async (variantId, file) => {
  if (!file) throwError(400, "Choose an image to upload");

  const [variant] = await sequelize.query(
    `SELECT id, images FROM ProductVariants WHERE id = :variantId`,
    { replacements: { variantId }, type: QueryTypes.SELECT },
  );

  if (!variant) throwError(404, "Variant not found");

  const imageUrl = file.filename;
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

  return {
    variantId,
    url: toAbsoluteImageUrl(imageUrl),
  };
};

const createProduct = async (body, files = []) => {
  const { name, code, categoryId, price, description, variants, details } =
    body;
  const [category] = await sequelize.query(
    `SELECT name FROM Categories WHERE id = :categoryId`,
    { replacements: { categoryId }, type: QueryTypes.SELECT },
  );
  if (!category) throwError(400, "That category does not exist");

  const [existingCode] = await sequelize.query(
    `SELECT id FROM Products WHERE code = :code`,
    { replacements: { code }, type: QueryTypes.SELECT },
  );
  if (existingCode) throwError(409, `Product code "${code}" is already in use`);

  const [productId] = await sequelize.query(
    `INSERT INTO Products (code, name, description, categoryId, price, details)
     VALUES (:code, :name, :description, :categoryId, :price, :details)`,
    {
      replacements: {
        code,
        name,
        description: description || null,
        categoryId,
        price,
        details: details ? JSON.stringify(details) : null,
      },
      type: QueryTypes.INSERT,
    },
  );

  const filesByVariantIndex = {};
  if (Array.isArray(files)) {
    files.forEach((file) => {
      const match = file.fieldname.match(/^images_(\d+)$/);
      if (match) {
        const idx = parseInt(match[1], 10);
        if (!filesByVariantIndex[idx]) {
          filesByVariantIndex[idx] = [];
        }
        filesByVariantIndex[idx].push(file);
      }
    });
  }

  for (let idx = 0; idx < variants.length; idx++) {
    const entry = variants[idx];
    const variantFiles = filesByVariantIndex[idx] || [];
    const imagesArray = variantFiles.map((file) => ({
      imageUrl: file.filename,
    }));

    await sequelize.query(
      `INSERT INTO ProductVariants (productId, size, colour, stockQuantity, images)
       VALUES (:productId, :size, :colour, :stock, :images)`,
      {
        replacements: {
          productId,
          size: entry.size,
          colour: entry.colour,
          stock: entry.stock,
          images: JSON.stringify(imagesArray),
        },
        type: QueryTypes.INSERT,
      },
    );
  }
  const rows = await sequelize.query(
    `SELECT id, size, colour, stockQuantity AS stock, images
     FROM ProductVariants WHERE productId = :productId ORDER BY id`,
    { replacements: { productId }, type: QueryTypes.SELECT },
  );

  const parsedVariants = rows.map((row) => {
    let imgs = [];
    try {
      imgs =
        typeof row.images === "string"
          ? JSON.parse(row.images)
          : (row.images ?? []);
      imgs = Array.isArray(imgs) ? imgs : [];
    } catch {
      imgs = [];
    }
    return {
      id: row.id,
      size: row.size,
      colour: row.colour,
      stock: Number(row.stock),
      images: imgs.map((img) => ({
        url: toAbsoluteImageUrl(img.imageUrl),
      })),
    };
  });

  const product = {
    id: productId,
    code,
    name,
    categoryId,
    category: category.name,
    price: Number(price),
    description: description || null,
    details: details ?? null,
    stock: rows.reduce((total, row) => total + Number(row.stock), 0),
    variants: parsedVariants,
  };

  try {
    await makeProduct(product);
    console.log(`Product ${productId} indexed in Milvus`);
  } catch (error) {
    console.error(`Failed to index product ${productId}:`, error);
  }

  return product;
};

const addProductVariant = async (productId, body) => {
  const { size, colour, stock } = body;

  const [product] = await sequelize.query(
    `SELECT id FROM Products WHERE id = :productId`,
    {
      replacements: { productId },
      type: QueryTypes.SELECT,
    },
  );

  if (!product) throwError(404, "Product not found");

  const [clash] = await sequelize.query(
    `SELECT id FROM ProductVariants
     WHERE productId = :productId AND size <=> :size AND colour <=> :colour`,
    { replacements: { productId, size, colour }, type: QueryTypes.SELECT },
  );

  if (clash) {
    throwError(
      409,
      "That size and colour combination already exists on this product",
    );
  }

  const [variantId] = await sequelize.query(
    `INSERT INTO ProductVariants (productId, size, colour, stockQuantity)
     VALUES (:productId, :size, :colour, :stock)`,
    {
      replacements: { productId, size, colour, stock },
      type: QueryTypes.INSERT,
    },
  );

  return {
    id: variantId,
    productId: Number(productId),
    size,
    colour,
    stock,
    images: [],
  };
};

const PRODUCT_COLUMNS = {
  code: "code",
  name: "name",
  categoryId: "categoryId",
  price: "price",
  description: "description",
  details: "details",
};

const updateProduct = async (id, body) => {
  const [existingProduct] = await sequelize.query(
    `SELECT id FROM Products WHERE id = :id`,
    { replacements: { id }, type: QueryTypes.SELECT },
  );
  if (!existingProduct) throwError(404, "Product not found");

  if (body.categoryId !== undefined) {
    const [category] = await sequelize.query(
      `SELECT id FROM Categories WHERE id = :categoryId`,
      {
        replacements: { categoryId: body.categoryId },
        type: QueryTypes.SELECT,
      },
    );
    if (!category) throwError(400, "That category does not exist");
  }

  const sent = Object.keys(PRODUCT_COLUMNS).filter(
    (field) => body[field] !== undefined,
  );

  if (sent.length > 0) {
    const assignments = sent
      .map((field) => `${PRODUCT_COLUMNS[field]} = :${field}`)
      .join(", ");

    const replacements = { id };
    for (const field of sent) {
      if (field === "description") {
        replacements[field] = body[field] || null;
      } else if (field === "details") {
        replacements[field] = body[field] ? JSON.stringify(body[field]) : null;
      } else {
        replacements[field] = body[field];
      }
    }

    await sequelize.query(`UPDATE Products SET ${assignments} WHERE id = :id`, {
      replacements,
      type: QueryTypes.UPDATE,
    });
  }

  if (Array.isArray(body.variants)) {
    const destroyIds = body.variants
      .filter((v) => v.id && v._destroy === true)
      .map((v) => v.id);

    if (destroyIds.length > 0) {
      await sequelize.query(`DELETE FROM ProductVariants WHERE id IN (:ids)`, {
        replacements: { ids: destroyIds },
        type: QueryTypes.DELETE,
      });
    }

    const updateCandidates = body.variants.filter(
      (v) => v.id && v._destroy !== true,
    );
    for (const v of updateCandidates) {
      const updates = [];
      const replacements = { vid: v.id };

      if (v.size !== undefined) {
        updates.push("size = :size");
        replacements.size = v.size || null;
      }
      if (v.colour !== undefined) {
        updates.push("colour = :colour");
        replacements.colour = v.colour || null;
      }
      if (v.stock !== undefined) {
        updates.push("stockQuantity = :stock");
        replacements.stock = v.stock;
      }
      if (v.images !== undefined) {
        const cleanImages = (v.images || []).map((img) => {
          let raw = img?.imageUrl || img?.url || "";
          if (/^https?:\/\//i.test(raw)) {
            try {
              raw = new URL(raw).pathname;
            } catch {
              /* keep raw */
            }
          }
          return {
            imageUrl: raw
              .replace(/^\/?clothes\//i, "")
              .replace(/^\//, "")
              .trim(),
          };
        });
        updates.push("images = :images");
        replacements.images = JSON.stringify(cleanImages);
      }

      if (updates.length > 0) {
        await sequelize.query(
          `UPDATE ProductVariants SET ${updates.join(", ")} WHERE id = :vid`,
          { replacements, type: QueryTypes.UPDATE },
        );
      }
    }

    const newCandidates = body.variants.filter(
      (v) => !v.id && v._destroy !== true,
    );
    if (newCandidates.length > 0) {
      const remainingVariants = await sequelize.query(
        `SELECT size, colour FROM ProductVariants WHERE productId = :productId`,
        { replacements: { productId: id }, type: QueryTypes.SELECT },
      );

      const existsCombination = (size, colour) => {
        const sizeNorm = (size || "").trim().toLowerCase();
        const colourNorm = (colour || "").trim().toLowerCase();

        return remainingVariants.some((rv) => {
          const rvSize = (rv.size || "").trim().toLowerCase();
          const rvColour = (rv.colour || "").trim().toLowerCase();
          return rvSize === sizeNorm && rvColour === colourNorm;
        });
      };

      const seenCombinations = new Set();
      for (const v of newCandidates) {
        const size = v.size || null;
        const colour = v.colour || null;
        const comboKey = `${(size || "").trim().toLowerCase()}|${(colour || "").trim().toLowerCase()}`;

        if (existsCombination(size, colour) || seenCombinations.has(comboKey)) {
          throwError(
            409,
            "That size and colour combination already exists on this product",
          );
        }
        seenCombinations.add(comboKey);
      }

      const valueClauses = [];
      const replacements = { productId: id };

      newCandidates.forEach((v, idx) => {
        valueClauses.push(
          `(:productId, :size${idx}, :colour${idx}, :stock${idx}, :images${idx})`,
        );
        replacements[`size${idx}`] = v.size || null;
        replacements[`colour${idx}`] = v.colour || null;
        replacements[`stock${idx}`] = v.stock || 0;
        replacements[`images${idx}`] = JSON.stringify(v.images || []);
      });

      const bulkInsertSql = `
        INSERT INTO ProductVariants (productId, size, colour, stockQuantity, images)
        VALUES ${valueClauses.join(", ")}
      `;

      await sequelize.query(bulkInsertSql, {
        replacements,
        type: QueryTypes.INSERT,
      });
    }
  }

  const [product] = await sequelize.query(
    `SELECT p.id AS id, p.code AS code, p.name AS name, p.categoryId AS categoryId,
            c.name AS category, p.price AS price, p.description AS description,
            p.details AS details
     FROM Products p
     LEFT JOIN Categories c ON c.id = p.categoryId
     WHERE p.id = :id`,
    { replacements: { id }, type: QueryTypes.SELECT },
  );

  const variants = await sequelize.query(
    `SELECT id, size, colour, stockQuantity AS stock, images
     FROM ProductVariants
     WHERE productId = :productId
     ORDER BY id ASC`,
    { replacements: { productId: id }, type: QueryTypes.SELECT },
  );

  const parsedVariants = variants.map((v) => {
    let imgs = [];
    try {
      imgs =
        typeof v.images === "string" ? JSON.parse(v.images) : (v.images ?? []);
      imgs = Array.isArray(imgs) ? imgs : [];
    } catch {
      imgs = [];
    }

    return {
      id: v.id,
      size: v.size,
      colour: v.colour,
      stock: Number(v.stock),
      images: imgs.map((img) => ({ url: toAbsoluteImageUrl(img.imageUrl) })),
    };
  });

  const result = {
    ...product,
    price: Number(product.price),
    details: product.details
      ? typeof product.details === "string"
        ? JSON.parse(product.details)
        : product.details
      : null,
    variants: parsedVariants,
  };

  try {
    await recreateProduct(result);
    console.log(`Product ${id} re-indexed in Milvus`);
  } catch (error) {
    console.error(`Failed to re-index product ${id}:`, error);
  }

  return result;
};

const deleteProduct = async (id) => {
  const [product] = await sequelize.query(
    `SELECT p.id AS id, p.name AS name, COUNT(oi.id) AS orderedCount
     FROM Products p
     LEFT JOIN OrderItems oi ON oi.productId = p.id
     WHERE p.id = :id
     GROUP BY p.id, p.name`,
    { replacements: { id }, type: QueryTypes.SELECT },
  );

  if (!product) throwError(404, "Product not found");

  const ordered = Number(product.orderedCount);
  if (ordered > 0) {
    throwError(
      409,
      `${product.name} appears on ${ordered} order line${ordered === 1 ? "" : "s"} and cannot be deleted. Set its stock to zero to take it off sale.`,
    );
  }

  await sequelize.query(`DELETE FROM Products WHERE id = :id`, {
    replacements: { id },
    type: QueryTypes.DELETE,
  });

  return Number(id);
};

const VOIDED = VOIDED_STATUSES;
const RANGES = {
  "1d": { unit: "hour" },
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

//number of units or items sold in a given time period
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
  SELECT COUNT(*) AS customers FROM Users WHERE role = 'customer' AND createdAt >= :start
`;

const RECENT_SQL = `
  SELECT o.id AS id, o.orderNo AS orderNo, o.totalAmount AS total,
         o.status AS status, o.createdAt AS placedAt,
         u.name AS customerName, u.email AS customerEmail
  FROM Orders o
  LEFT JOIN Users u ON u.id = o.userId
  ORDER BY o.createdAt DESC, o.id DESC
  LIMIT 5
`;

const BEST_SELLERS_SQL = `
  SELECT p.id AS id, p.code AS code, p.name AS name, p.price AS price,
         COALESCE(SUM(oi.quantity), 0) AS unitsSold,
         COALESCE(SUM(oi.quantity * oi.price), 0) AS revenue
  FROM OrderItems oi
  JOIN Orders o ON o.id = oi.orderId
  JOIN Products p ON p.id = oi.productId
  WHERE o.createdAt >= :start AND o.status NOT IN (:voided)
  GROUP BY p.id, p.code, p.name, p.price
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

  if (range === "1d") return start;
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

const getStats = async (range) => {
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
    sequelize.query(CUSTOMERS_SQL, {
      replacements: { start },
      type: QueryTypes.SELECT,
    }),
    sequelize.query(RECENT_SQL, { type: QueryTypes.SELECT }),
    sequelize.query(BEST_SELLERS_SQL, {
      replacements: { start, voided: VOIDED },
      type: QueryTypes.SELECT,
    }),
    sequelize.query(MOST_SOLD_CATEGORY_SQL, {
      replacements: { start, voided: VOIDED },
      type: QueryTypes.SELECT,
    }),
  ]);

  return {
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
      code: product.code,
      name: product.name,
      price: Number(product.price),
      unitsSold: Number(product.unitsSold),
      revenue: Number(product.revenue),
    })),
  };
};

//dashboard kpis services:
const TIME_RANGE = {
  "1d": { unit: "hour" },
  "7d": { unit: "day", days: 7 },
  "30d": { unit: "day", days: 30 },
};

const WEEK_DAYS = 7;

const getDashboardKpis = async (timeFilter) => {
  const { unit } = TIME_RANGE[timeFilter];
  const now = new Date();
  const start = startOf(timeFilter, now);

  const [totals, [{ customers }], trendRows] = await Promise.all([
    windowTotals(start),
    sequelize.query(CUSTOMERS_SQL, {
      replacements: { start },
      type: QueryTypes.SELECT,
    }),
    sequelize.query(TREND_SQL, {
      replacements: { start, voided: VOIDED, format: BUCKET_FORMAT[unit] },
      type: QueryTypes.SELECT,
    }),
  ]);

  return {
    summary: {
      totalRevenue: totals.revenue,
      totalOrders: totals.orders,
      averageOrderValue: totals.orders
        ? +(totals.revenue / totals.orders).toFixed(1)
        : 0,
      customers: Number(customers),
    },
    revenueChart: {
      bucket: unit,
      data: fillBuckets(trendRows, start, now, unit),
    },
  };
};

const getDashboardWeeklyStats = async () => {
  const now = new Date();
  const weekStart = startOf("7d", now);

  const [week, [mostSoldCategory]] = await Promise.all([
    windowTotals(weekStart),
    sequelize.query(MOST_SOLD_CATEGORY_SQL, {
      replacements: { start: weekStart, voided: VOIDED },
      type: QueryTypes.SELECT,
    }),
  ]);

  return {
    ordersPerDay: week.orders ? +(week.orders / WEEK_DAYS).toFixed(1) : 0,
    itemsSold: week.units,
    mostSoldCategory: mostSoldCategory?.categoryName ?? "—",
  };
};

const getDashboardRecentStats = async () => {
  const now = new Date();
  const thirtyDayStart = startOf("30d", now);

  const [recent, bestSellers] = await Promise.all([
    sequelize.query(RECENT_SQL, { type: QueryTypes.SELECT }),
    sequelize.query(BEST_SELLERS_SQL, {
      replacements: { start: thirtyDayStart, voided: VOIDED },
      type: QueryTypes.SELECT,
    }),
  ]);

  return {
    recentOrders: recent.map((o) => ({
      id: o.id,
      orderNo: o.orderNo,
      customerName: o.customerName || "—",
      status: o.status,
      total: Number(o.total),
    })),
    bestSellingProducts: bestSellers.map((p, i) => ({
      rank: i + 1,
      id: p.id,
      name: p.name,
      price: Number(p.price),
      unitsSold: Number(p.unitsSold),
    })),
  };
};

const updateOrderStatus = async (id, status) => {
  const [order] = await sequelize.query(
    `SELECT status AS status, discountId AS discountId FROM Orders WHERE id = :id`,
    { replacements: { id }, type: QueryTypes.SELECT },
  );

  if (!order) throwError(404, "Order not found");

  if (status === "cancelled" && order.status !== "cancelled") {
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

  return updatedOrder;
};

const updateProductVariant = async (id, body) => {
  const { size, colour, stock, images } = body;

  const [variant] = await sequelize.query(
    `SELECT id FROM ProductVariants WHERE id = :id`,
    { replacements: { id }, type: QueryTypes.SELECT },
  );
  if (!variant) throwError(404, "Variant not found");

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
    const cleanImages = images.map((img) => {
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

  return {
    ...updated,
    images: parseImages(updated.images).map((img) => ({
      url: toAbsoluteImageUrl(img?.imageUrl),
    })),
  };
};

const deleteProductVariant = async (id) => {
  const [variant] = await sequelize.query(
    `SELECT id FROM ProductVariants WHERE id = :id`,
    { replacements: { id }, type: QueryTypes.SELECT },
  );
  if (!variant) throwError(404, "Variant not found");

  await sequelize.query(`DELETE FROM ProductVariants WHERE id = :id`, {
    replacements: { id },
    type: QueryTypes.DELETE,
  });

  return Number(id);
};

export {
  addVariantImage,
  createProduct,
  addProductVariant,
  updateProduct,
  deleteProduct,
  getStats,
  updateOrderStatus,
  updateProductVariant,
  deleteProductVariant,
  getDashboardKpis,
  getDashboardWeeklyStats,
  getDashboardRecentStats,
};
