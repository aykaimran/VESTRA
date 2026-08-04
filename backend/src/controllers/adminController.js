/**
 * Admin controllers handling catalogue updates, inventory management, order status
 * changes, and dashboard metrics retrieval.
 */

import {
  addVariantImage as uploadVariantImage,
  createProduct as insertProduct,
  addProductVariant as insertProductVariant,
  updateProduct as modifyProduct,
  deleteProduct as removeProduct,
  getStats as fetchStats,
  updateOrderStatus as modifyOrderStatus,
  updateProductVariant as modifyProductVariant,
  deleteProductVariant as removeProductVariant,
} from "../services/adminService.js";
import { handleError } from "../services/errorService.js";
import { generateProductDescription } from "../services/aiService.js";
import { processBulkImport } from "../services/bulkImportService.js";

export const addVariantImage = async (req, res) => {
  try {
    const { variantId } = req.body;
    const image = await uploadVariantImage(variantId, req.file);
    res.status(201).json({
      message: "Image uploaded",
      image,
    });
  } catch (error) {
    return handleError(res, error, "Upload image");
  }
};

export const createProduct = async (req, res) => {
  try {
    const product = await insertProduct(req.body, req.files);
    res.status(201).json({
      message: "Product created",
      product,
    });
  } catch (error) {
    return handleError(res, error, "Create product");
  }
};

export const addProductVariant = async (req, res) => {
  try {
    const { id } = req.params;
    const variant = await insertProductVariant(id, req.body);
    res.status(201).json({
      message: "Variant added",
      variant,
    });
  } catch (error) {
    return handleError(res, error, "Add variant");
  }
};

export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await modifyProduct(id, req.body);
    res.json({
      message: "Product updated",
      product,
    });
  } catch (error) {
    return handleError(res, error, "Update product");
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedId = await removeProduct(id);
    res.json({ message: "Product deleted", id: deletedId });
  } catch (error) {
    return handleError(res, error, "Delete product");
  }
};

export const getStats = async (req, res) => {
  try {
    const range = req.query.range;
    const stats = await fetchStats(range);
    res.json(stats);
  } catch (error) {
    return handleError(res, error, "Fetch dashboard stats");
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const updatedOrder = await modifyOrderStatus(id, status);
    res.json({ message: "Order updated", order: updatedOrder });
  } catch (error) {
    return handleError(res, error, "Update order status");
  }
};

export const updateProductVariant = async (req, res) => {
  try {
    const { id } = req.params;
    const variant = await modifyProductVariant(id, req.body);
    res.json({
      message: "Variant updated",
      variant,
    });
  } catch (error) {
    return handleError(res, error, "Update variant");
  }
};

export const deleteProductVariant = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedId = await removeProductVariant(id);
    res.json({ message: "Variant deleted", id: deletedId });
  } catch (error) {
    return handleError(res, error, "Delete variant");
  }
};

export const generateDescription = async (req, res) => {
  try {
    const description = await generateProductDescription(req.body);
    res.json({ description });
  } catch (error) {
    return handleError(res, error, "Generate description");
  }
};

export const bulkImportProducts = async (req, res) => {
  try {
    const csvFile = req.files?.csv?.[0];
    const zipFile = req.files?.zip?.[0];

    const result = await processBulkImport({ csvFile, zipFile });
    res.status(200).json(result);
  } catch (error) {
    return handleError(res, error, "Bulk import products");
  }
};

