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
import config from "../config/config.js";
import { throwError } from "./errorService.js";

const DEFAULT_ROLE = config.roles.default;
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

const getProducts = async (role = DEFAULT_ROLE) => {
  if (role === "admin") {
    const OVERVIEW_SQL = `
      SELECT p.id AS productId, p.code AS code, p.name AS name, p.price AS price,
             p.description AS description, p.details AS details,
             p.categoryId AS categoryId, c.name AS category,
             v.id AS variantId, v.size AS size, v.colour AS colour,
             v.stockQuantity AS stock, v.images AS imagesJson
      FROM Products p
      LEFT JOIN Categories c ON c.id = p.categoryId
      LEFT JOIN ProductVariants v ON v.productId = p.id
      ORDER BY p.id, v.id
    `;

    const rows = await sequelize.query(OVERVIEW_SQL, {
      type: QueryTypes.SELECT,
    });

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
          code: row.code,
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
          images: imgs.map((img) => ({
            url: toAbsoluteImageUrl(img?.imageUrl),
          })),
        };
        variants.set(row.variantId, variant);
        product.variants.push(variant);
        product.stock += variant.stock;
      }
    }

    return [...products.values()];
  } else {
    const products = await Products.findAll({
      attributes: ["id", "name", "description", "categoryId", "price"],
      include: VARIANT_INCLUDE,
      order: [["id", "ASC"], ...VARIANT_ORDER],
    });

    return products.map(toCard);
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

export { getProducts, getProductById };
