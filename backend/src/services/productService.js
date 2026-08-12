/**
 * Product service containing database query operations for public catalogue
 * views, including retrieving products and fetching specific product details.
 */

import { QueryTypes } from "sequelize";
import sequelize from "../config/db.js";
import {
  Products,
  ProductVariants,
  Categories,
  Reviews,
  User,
} from "../models/index.js";
import { toAbsoluteImageUrl } from "../utils/imageUrl.js";
import { throwError } from "./errorService.js";
import {
  USER_ROLES,
  STOCK_LEVELS,
  LOW_STOCK_THRESHOLD,
  MAX_PAGINATION_LIMIT,
  VOIDED_STATUSES,
} from "../constants/index.js";

const DEFAULT_ROLE = USER_ROLES.CUSTOMER;
const CATEGORY_INCLUDE = {
  model: Categories,
  as: "Category",
  attributes: ["id", "name", "isVisible"],
  where: { isVisible: true },
  required: true,
};

const VARIANT_INCLUDE = [
  CATEGORY_INCLUDE,
  {
    model: ProductVariants,
    attributes: ["id", "size", "colour", "stockQuantity", "images"],
  },
];

const VARIANT_ORDER = [[ProductVariants, "id", "ASC"]];

const variantImages = (variant) => {
  const imgs = variant?.images ?? [];
  return (Array.isArray(imgs) ? imgs : []).map((img) =>
    toAbsoluteImageUrl(img?.imageUrl),
  );
};

const toCard = (row) => {
  const product = row.toJSON();
  const variants = product.ProductVariants ?? [];
  const primaryVariant = variants[0] ?? null;
  const images = primaryVariant ? variantImages(primaryVariant) : [];

  return {
    id: product.id,
    name: product.name,
    description: product.description,
    categoryId: product.categoryId,
    category: product.Category?.name ?? null,
    price: Number(product.price),
    image: images[0] ?? null,
    colour: primaryVariant?.colour ?? null,
    size: primaryVariant?.size ?? null,
    stock: variants.reduce(
      (total, variant) => total + (variant.stockQuantity ?? 0),
      0,
    ),
  };
};

const toDetail = (row) => {
  const product = row.toJSON();
  const variants = product.ProductVariants ?? [];

  return {
    id: product.id,
    code: product.code,
    name: product.name,
    description: product.description,
    categoryId: product.categoryId,
    category: product.Category?.name ?? null,
    price: Number(product.price),
    details: product.details ?? null,
    variants: variants.map((variant) => ({
      id: variant.id,
      size: variant.size,
      colour: variant.colour,
      stock: variant.stockQuantity ?? 0,
      images: variantImages(variant),
    })),
  };
};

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

const getProducts = async (
  role = DEFAULT_ROLE,
  cursor = 0,
  limit = MAX_PAGINATION_LIMIT,
  search = "",
  category = "",
  stockLevel = "all",
) => {
  if (role === USER_ROLES.ADMIN) {
    const conditions = ["p.id > :cursor"];
    const replacements = { cursor: cursor, limit: limit + 1 };

    if (search) {
      conditions.push(`
    (p.name LIKE :search OR 
     p.code LIKE :search OR 
     c.name LIKE :search)
  `);
      replacements.search = `%${search}%`;
    }

    if (category) {
      conditions.push("c.name = :catName");
      replacements.catName = category;
    }

    let havingCondition = "";
    if (stockLevel === STOCK_LEVELS.OUT) {
      havingCondition = "COALESCE(SUM(v.stockQuantity), 0) = 0";
    } else if (stockLevel === STOCK_LEVELS.LOW) {
      havingCondition = `COALESCE(SUM(v.stockQuantity), 0) > 0 AND COALESCE(SUM(v.stockQuantity), 0) <= ${LOW_STOCK_THRESHOLD}`;
    } else if (stockLevel === STOCK_LEVELS.OK) {
      havingCondition = `COALESCE(SUM(v.stockQuantity), 0) > ${LOW_STOCK_THRESHOLD}`;
    }

    const whereClause = conditions.join(" AND ");
    const havingClause = havingCondition ? `HAVING ${havingCondition}` : "";

    const [idRows, categories] = await Promise.all([
      sequelize.query(
        `SELECT p.id
         FROM Products p
         LEFT JOIN Categories c ON c.id = p.categoryId
         LEFT JOIN ProductVariants v ON v.productId = p.id
         WHERE ${whereClause}
         GROUP BY p.id
         ${havingClause}
         ORDER BY p.id ASC
         LIMIT :limit`,
        { replacements, type: QueryTypes.SELECT },
      ),
      sequelize.query(`SELECT id, name FROM Categories ORDER BY name ASC`, {
        type: QueryTypes.SELECT,
      }),
    ]);

    if (!idRows.length) {
      return { rows: [], categories };
    }

    const productIds = idRows.map((r) => r.id);

    const rows = await sequelize.query(
      `SELECT p.id AS productId, p.code AS code, p.name AS name, p.price AS price,
              p.description AS description, p.details AS details,
              p.categoryId AS categoryId, c.name AS category,
              COUNT(DISTINCT r.id) AS reviewCount,
              COALESCE(AVG(r.rating), 0) AS rating,
              v.id AS variantId, v.size AS size, v.colour AS colour,
              v.stockQuantity AS stock, v.images AS imagesJson
       FROM Products p
       LEFT JOIN Categories c ON c.id = p.categoryId
       LEFT JOIN ProductVariants v ON v.productId = p.id
       LEFT JOIN Reviews r ON r.productId = p.id AND r.isDeleted = 0
       WHERE p.id IN (:productIds)
       GROUP BY p.id, v.id
       ORDER BY p.id ASC, v.id ASC`,
      { replacements: { productIds }, type: QueryTypes.SELECT },
    );

    const products = new Map();
    const variantsSeen = new Set();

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
          code: row.code,
          name: row.name,
          categoryId: row.categoryId,
          category: row.category,
          price: Number(row.price),
          description: row.description,
          details,
          rating: Number(Number(row.rating || 0).toFixed(1)),
          reviewCount: Number(row.reviewCount || 0),
          stock: 0,
          variants: [],
        });
      }
      const product = products.get(row.productId);

      if (row.variantId && !variantsSeen.has(row.variantId)) {
        variantsSeen.add(row.variantId);
        const imgs = parseImages(row.imagesJson);
        const variant = {
          id: row.variantId,
          size: row.size,
          colour: row.colour,
          stock: row.stock ?? 0,
          images: imgs.map((img) => ({
            url: toAbsoluteImageUrl(img?.imageUrl),
          })),
        };
        product.variants.push(variant);
        product.stock += variant.stock;
      }
    }

    return { rows: [...products.values()], categories };
  } else {
    const conditions = ["p.id > :cursor", "c.isVisible = 1"];
    const replacements = {
      cursor: cursor,
      limit: limit + 1,
    };

    const idRows = await sequelize.query(
      `SELECT p.id FROM Products p
       INNER JOIN Categories c ON c.id = p.categoryId AND c.isVisible = 1
       WHERE ${conditions.join(" AND ")}
       ORDER BY p.id ASC
       LIMIT :limit`,
      { replacements, type: QueryTypes.SELECT },
    );

    if (!idRows.length) {
      return { rows: [] };
    }

    const productIds = idRows.map((r) => r.id);

    const products = await sequelize.query(
      `SELECT p.id, p.name, p.description, p.categoryId, p.price,
              c.name AS categoryName,
              v.id AS variantId, v.size, v.colour, v.stockQuantity, v.images AS imagesJson
       FROM Products p
       INNER JOIN Categories c ON c.id = p.categoryId AND c.isVisible = 1
       LEFT JOIN ProductVariants v ON v.productId = p.id
       WHERE p.id IN (:productIds)
       ORDER BY p.id ASC, v.id ASC`,
      { replacements: { productIds }, type: QueryTypes.SELECT },
    );

    const productMap = new Map();
    const variantsSeen = new Set();

    for (const row of products) {
      if (!productMap.has(row.id)) {
        productMap.set(row.id, {
          id: row.id,
          name: row.name,
          description: row.description,
          categoryId: row.categoryId,
          category: row.categoryName ?? null,
          price: Number(row.price),
          image: null,
          colour: null,
          size: null,
          stock: 0,
        });
      }
      const product = productMap.get(row.id);

      if (row.variantId && !variantsSeen.has(row.variantId)) {
        variantsSeen.add(row.variantId);
        const imgs = parseImages(row.imagesJson);
        product.stock += row.stockQuantity ?? 0;
        if (!product.image) {
          product.image = imgs[0] ? toAbsoluteImageUrl(imgs[0].imageUrl) : null;
          product.colour = row.colour ?? null;
          product.size = row.size ?? null;
        }
      }
    }

    return { rows: [...productMap.values()] };
  }
};

const getProductById = async (id) => {
  const product = await Products.findByPk(id, {
    attributes: [
      "id",
      "code",
      "name",
      "description",
      "categoryId",
      "price",
      "details",
    ],
    include: VARIANT_INCLUDE,
    order: VARIANT_ORDER,
  });

  if (!product) {
    return null;
  }

  const detail = toDetail(product);

  try {
    const reviews = await Reviews.findAll({
      where: { productId: id, isDeleted: false },
      include: [
        {
          model: User,
          attributes: ["name"],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    detail.reviews = reviews.map((r) => {
      const details = r.details || {};
      const imgs = (details.images || []).map((img) => toAbsoluteImageUrl(img));
      return {
        id: r.id,
        userName: r.User?.name || "Anonymous",
        rating: r.rating,
        title: details.title || "",
        description: details.description || "",
        images: imgs,
        createdAt: r.createdAt,
      };
    });
  } catch (error) {
    console.error("Error fetching reviews for product details:", error);
    detail.reviews = [];
  }

  return detail;
};

export const getExistingProductsByCodes = async (codes) => {
  if (!codes || codes.length === 0) return [];

  const products = await sequelize.query(
    `SELECT id, code, categoryId, details FROM Products WHERE code IN (:codes)`,
    { replacements: { codes }, type: QueryTypes.SELECT },
  );
  return products;
};

export const getExistingVariantsByProductIds = async (productIds) => {
  if (!productIds || productIds.length === 0) return [];

  const variants = await sequelize.query(
    `SELECT id, productId, UPPER(TRIM(COALESCE(size, ''))) AS sizeNorm, 
            LOWER(TRIM(COALESCE(colour, ''))) AS colourNorm 
     FROM ProductVariants WHERE productId IN (:ids)`,
    { replacements: { ids: productIds }, type: QueryTypes.SELECT },
  );
  return variants;
};

export const getProductsWithVariantsByIds = async (productIds) => {
  if (!productIds || productIds.length === 0) return [];

  const rows = await sequelize.query(
    `SELECT p.id AS productId, p.name, p.description, p.price, p.details,
            c.name AS category,
            pv.id AS variantId, pv.size, pv.colour
     FROM Products p
     JOIN Categories c ON c.id = p.categoryId
     LEFT JOIN ProductVariants pv ON pv.productId = p.id
     WHERE p.id IN (:ids)
     ORDER BY p.id, pv.id`,
    { replacements: { ids: productIds }, type: QueryTypes.SELECT },
  );

  const productMap = new Map();
  for (const row of rows) {
    if (!productMap.has(row.productId)) {
      productMap.set(row.productId, {
        id: row.productId,
        name: row.name,
        description: row.description,
        price: Number(row.price),
        category: row.category,
        details:
          typeof row.details === "string"
            ? JSON.parse(row.details)
            : (row.details ?? null),
        variants: [],
      });
    }
    if (row.variantId) {
      productMap.get(row.productId).variants.push({
        id: row.variantId,
        size: row.size,
        colour: row.colour,
      });
    }
  }

  return [...productMap.values()];
};

export const createProducts = async (productsData) => {
  //made this function to support bulk insert
  if (!productsData || productsData.length === 0) return [];

  const BATCH_SIZE = 50;
  const insertedIds = [];

  for (let i = 0; i < productsData.length; i += BATCH_SIZE) {
    const batch = productsData.slice(i, i + BATCH_SIZE);

    //for single product, use simpler query
    if (batch.length === 1) {
      const product = batch[0];
      const [result] = await sequelize.query(
        `INSERT INTO Products (code, name, description, categoryId, price, details) 
         VALUES (?, ?, ?, ?, ?, ?)`,
        {
          replacements: [
            product.code,
            product.name,
            product.description || null,
            product.categoryId,
            product.price,
            JSON.stringify(product.details || {}),
          ],
          type: QueryTypes.INSERT,
        },
      );
      insertedIds.push(result);
    } else {
      // Bulk insert
      const placeholders = batch.map(() => "(?, ?, ?, ?, ?, ?)").join(", ");
      const values = batch.flatMap((p) => [
        p.code,
        p.name,
        p.description || null,
        p.categoryId,
        p.price,
        JSON.stringify(p.details || {}),
      ]);

      const [result] = await sequelize.query(
        `INSERT INTO Products (code, name, description, categoryId, price, details) 
         VALUES ${placeholders}`,
        {
          replacements: values,
          type: QueryTypes.INSERT,
        },
      );

      //get the first inserted ID
      const firstId = result;
      for (let j = 0; j < batch.length; j++) {
        insertedIds.push(Number(firstId) + j);
      }
    }
  }

  return insertedIds;
};

export const createVariants = async (variantsData) => {
  if (!variantsData || variantsData.length === 0) return [];

  const BATCH_SIZE = 50;
  const insertedCount = 0;

  for (let i = 0; i < variantsData.length; i += BATCH_SIZE) {
    const batch = variantsData.slice(i, i + BATCH_SIZE);

    if (batch.length === 1) {
      const variant = batch[0];
      await sequelize.query(
        `INSERT INTO ProductVariants (productId, size, colour, stockQuantity, images) 
         VALUES (?, ?, ?, ?, ?)`,
        {
          replacements: [
            variant.productId,
            variant.size || null,
            variant.colour || null,
            variant.stockQuantity || 0,
            JSON.stringify(variant.images || []),
          ],
          type: QueryTypes.INSERT,
        },
      );
    } else {
      const placeholders = batch.map(() => "(?, ?, ?, ?, ?)").join(", ");
      const values = batch.flatMap((v) => [
        v.productId,
        v.size || null,
        v.colour || null,
        v.stockQuantity || 0,
        JSON.stringify(v.images || []),
      ]);

      await sequelize.query(
        `INSERT INTO ProductVariants (productId, size, colour, stockQuantity, images) 
         VALUES ${placeholders}`,
        {
          replacements: values,
          type: QueryTypes.INSERT,
        },
      );
    }
  }

  return insertedCount;
};

const getProductSummary = async () => {
  const [[overview], [inventory]] = await Promise.all([
    sequelize.query(
      `SELECT
         COUNT(DISTINCT p.id) AS totalProducts,
         COUNT(DISTINCT p.categoryId) AS totalCategories,
         (
           SELECT COUNT(*)
           FROM (
             SELECT productId, SUM(stockQuantity) AS totalStock
             FROM ProductVariants
             GROUP BY productId
             HAVING totalStock > 0 AND totalStock <= :lowThreshold
           ) lowProds
         ) AS runningLow
       FROM Products p`,
      {
        replacements: { lowThreshold: LOW_STOCK_THRESHOLD },
        type: QueryTypes.SELECT,
      },
    ),
    sequelize.query(
      `SELECT COALESCE(SUM(p.price * v.stockQuantity), 0) AS inventoryValue
       FROM ProductVariants v
       JOIN Products p ON p.id = v.productId`,
      { type: QueryTypes.SELECT },
    ),
  ]);

  return {
    totalProducts: Number(overview.totalProducts),
    totalCategories: Number(overview.totalCategories),
    runningLow: Number(overview.runningLow),
    inventoryValue: Number(inventory.inventoryValue),
  };
};

const getProductsByIds = async (ids) => {
  if (!ids || ids.length === 0) return [];

  const numericIds = ids.map(Number);

  const rows = await sequelize.query(
    `SELECT p.id, p.name, p.description, p.categoryId, p.price,
            c.name AS categoryName,
            v.id AS variantId, v.colour, v.size, v.stockQuantity, v.images AS imagesJson
     FROM Products p
     INNER JOIN Categories c ON c.id = p.categoryId AND c.isVisible = 1
     LEFT JOIN ProductVariants v ON v.productId = p.id
     WHERE p.id IN (:ids)
     ORDER BY p.id ASC, v.id ASC`,
    { replacements: { ids: numericIds }, type: QueryTypes.SELECT },
  );

  const productMap = new Map();
  const variantsSeen = new Set();

  for (const row of rows) {
    if (!productMap.has(row.id)) {
      productMap.set(row.id, {
        id: row.id,
        name: row.name,
        description: row.description,
        categoryId: row.categoryId,
        category: row.categoryName ?? null,
        price: Number(row.price),
        image: null,
        colour: null,
        size: null,
        stock: 0,
      });
    }
    const product = productMap.get(row.id);

    if (row.variantId && !variantsSeen.has(row.variantId)) {
      variantsSeen.add(row.variantId);
      const imgs = parseImages(row.imagesJson);
      product.stock += row.stockQuantity ?? 0;
      if (!product.image) {
        product.image = imgs[0] ? toAbsoluteImageUrl(imgs[0].imageUrl) : null;
        product.colour = row.colour ?? null;
        product.size = row.size ?? null;
      }
    }
  }
  return numericIds.map((id) => productMap.get(id)).filter(Boolean); //reorder to match input order and filter out any missing products
};

export { getProducts, getProductById, getProductSummary, getProductsByIds };
