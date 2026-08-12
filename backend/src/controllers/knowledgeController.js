/**
 * Knowledge controller — handles semantic / AI-powered product search.
 * Delegates embedding + Milvus lookup to knowledgeService, then hydrates
 * full product data from MySQL via productService.
 */

import { searchProducts as knowledgeSearch } from "../services/knowledgeService.js";
import { getProductsByIds } from "../services/productService.js";
import { handleError } from "../services/errorService.js";

export const searchProducts = async (req, res) => {
  try {
    const { query } = req.body;
    const productIds = await knowledgeSearch(query);
    const products = await getProductsByIds(productIds);
    res.json({ products });
  } catch (error) {
    return handleError(res, error, "AI product search");
  }
};
