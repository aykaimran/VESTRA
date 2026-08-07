/**
 * Product controllers for public-facing catalogue views, allowing users
 * to retrieve all visible products or fetch a specific product's details.
 */

import {
  getProducts as fetchProducts,
  getProductById as fetchProductById,
} from "../services/productService.js";
import { handleError } from "../services/errorService.js";
import { buildPage } from "../utils/paginate.js";

export const getProducts = async (req, res) => {
  try {
    const { cursor, limit } = req.body.pagination;
    const { search = "", category = "", stockLevel = "all" } = req.body;
    const { rows, total } = await fetchProducts(
      req.user?.role,
      cursor,
      limit,
      search,
      category,
      stockLevel,
    );
    res.json(buildPage(rows, limit, total));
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
