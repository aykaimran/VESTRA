/**
 * Public read-only catalogue controllers.
 * Maps the Products/ProductVariants tree onto card and detail shapes.
 *
 * NOTE: There is no ProductImage table in the seed.js schema.
 * Images are read from the `images` JSON column on ProductVariants.
 * Each element in that array is: { imageUrl: string }
 */

import { Products, ProductVariants, Categories } from "../models/index.js";
import { toAbsoluteImageUrl } from "../utils/imageUrl.js";

const CATEGORY_INCLUDE = {
  model: Categories,
  as: "Category",
  attributes: ["id", "name"],
};

const VARIANT_INCLUDE = [
  CATEGORY_INCLUDE,
  {
    model: ProductVariants,
    attributes: ["id", "size", "colour", "stockQuantity", "images"],
  },
];

const VARIANT_ORDER = [[ProductVariants, "id", "ASC"]];

/**
 * Extract image URLs from the images JSON column on a variant.
 * The stored format is: [{ imageUrl: "uploads/clothes/filename.jpg" }, ...]
 */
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

export const getProducts = async (req, res) => {
  try {
    const products = await Products.findAll({
      attributes: ["id", "name", "description", "categoryId", "price"],
      include: VARIANT_INCLUDE,
      order: [["id", "ASC"], ...VARIANT_ORDER],
    });

    res.json({ products: products.map(toCard) });
  } catch (error) {
    console.error("Fetch products error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getProductById = async (req, res) => {
  try {
    const product = await Products.findByPk(req.params.id, {
      attributes: [
        "id",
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
      return res.status(404).json({ message: "Product not found" });
    }

    res.json({ product: toDetail(product) });
  } catch (error) {
    console.error("Fetch product error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
