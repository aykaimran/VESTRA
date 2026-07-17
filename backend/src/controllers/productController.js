/**
 * Read-only catalogue endpoints.
 *
 * The database splits a listing across three tables — Products holds the name
 * and price, ProductVariants holds the size/colour and the stock, and
 * ProductImage hangs off a variant. A card in the storefront needs one flat
 * object, so `toCard` collapses that tree before it reaches the client and the
 * frontend never has to know the schema's shape.
 *
 * `toDetail` is the other half of that: the detail page has to let a customer
 * pick between variants, so it keeps every variant with its own images and its
 * own stock rather than folding them together. The two mappers are deliberately
 * separate — a grid of cards would waste bandwidth on data it cannot show.
 *
 * Nothing here is behind requireAuth: the catalogue is what a visitor sees
 * before they have an account.
 */

import { Products, ProductVariants, ProductImage } from "../models/index.js";

const VARIANT_INCLUDE = [
  {
    model: ProductVariants,
    attributes: ["Id", "size", "colour", "StockQuantity"],
    include: [
      {
        model: ProductImage,
        attributes: ["Image_url", "display_order"],
      },
    ],
  },
];

const VARIANT_ORDER = [
  [ProductVariants, "Id", "ASC"],
  [ProductVariants, ProductImage, "display_order", "ASC"],
];

const toCard = (row) => {
  const product = row.toJSON();
  const variants = product.ProductVariants ?? [];
  const primaryVariant = variants[0] ?? null;
  const primaryImage = primaryVariant?.ProductImages?.[0] ?? null;

  return {
    id: product.Id,
    name: product.Name,
    description: product.Description,
    category: product.Category,
    price: Number(product.Price),
    image: primaryImage?.Image_url ?? null,
    colour: primaryVariant?.colour ?? null,
    size: primaryVariant?.size ?? null,
    stock: variants.reduce((total, variant) => total + (variant.StockQuantity ?? 0), 0),
  };
};

const toDetail = (row) => {
  const product = row.toJSON();
  const variants = product.ProductVariants ?? [];

  return {
    id: product.Id,
    name: product.Name,
    description: product.Description,
    category: product.Category,
    price: Number(product.Price),
    details: product.details ?? null,
    variants: variants.map((variant) => ({
      id: variant.Id,
      size: variant.size,
      colour: variant.colour,
      stock: variant.StockQuantity ?? 0,
      images: (variant.ProductImages ?? []).map((image) => image.Image_url),
    })),
  };
};

export const getProducts = async (req, res) => {
  try {
    const products = await Products.findAll({
      attributes: ["Id", "Name", "Description", "Category", "Price"],
      include: VARIANT_INCLUDE,
      order: [["Id", "ASC"], ...VARIANT_ORDER],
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
      attributes: ["Id", "Name", "Description", "Category", "Price", "details"],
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
