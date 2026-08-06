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
import config from "../config/config.js";

const MAX_LIMIT = config.pagination.maxLimit;

export const getProducts = async (req, res) => {
  try {
    const pagination = req.body?.pagination || {};
    const cursor = Number(pagination.cursor ?? req.body?.cursor ?? 0);
    const limit = Math.min(
      Math.max(Number(pagination.limit ?? req.body?.limit ?? MAX_LIMIT), 1),
      MAX_LIMIT,
    );
    const search = req.body?.search ?? "";
    const category = req.body?.category ?? req.body?.categoryId ?? undefined;
    const stockLevel = req.body?.stockLevel ?? undefined;
    const { rows, total } = await fetchProducts(req.user?.role, {
      cursor,
      limit,
      search,
      category,
      stockLevel,
    });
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
