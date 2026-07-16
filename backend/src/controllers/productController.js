/**
 * Read-only catalogue endpoints.
 *
 * The database splits a listing across three tables — Products holds the name
 * and price, ProductVariants holds the size/colour and the stock, and
 * ProductImage hangs off a variant. A card in the storefront needs one flat
 * object, so `toCard` collapses that tree before it reaches the client and the
 * frontend never has to know the schema's shape.
 *
 * Nothing here is behind requireAuth: the catalogue is what a visitor sees
 * before they have an account.
 */

import { Products, ProductVariants, ProductImage } from "../models/index.js";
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

export const getProducts = async (req, res) => {
  try {
    const products = await Products.findAll({
      attributes: ["Id", "Name", "Description", "Category", "Price"],
      include: [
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
      ],
      order: [
        ["Id", "ASC"],
        [ProductVariants, "Id", "ASC"],
        [ProductVariants, ProductImage, "display_order", "ASC"],
      ],
    });

    res.json({ products: products.map(toCard) });
  } catch (error) {
    console.error("Fetch products error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
