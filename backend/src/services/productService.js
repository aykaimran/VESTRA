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

export { getProducts, getProductById };
