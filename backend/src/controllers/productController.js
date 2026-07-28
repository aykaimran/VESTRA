/**
 * Product controllers for public-facing catalogue views, allowing users
 * to retrieve all visible products or fetch a specific product's details.
 */

import {
  getProducts as fetchProducts,
  getProductById as fetchProductById,
} from "../services/productService.js";
import { handleError } from "../services/errorService.js";

export const getProducts = async (req, res) => {
  try {
    const products = await fetchProducts(req.user?.role);
    res.json({ products });
  } catch (error) {
    return handleError(res, error, "Fetch products");
  }
};

export const getProductById = async (req, res) => {
  try {
    const product = await fetchProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }
    res.json({ product });
  } catch (error) {
    return handleError(res, error, "Fetch product");
  }
};
