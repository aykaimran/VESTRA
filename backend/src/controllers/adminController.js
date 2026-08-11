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
  getDashboardKpis as fetchDashboardKpis,
  getDashboardWeeklyStats as fetchDashboardWeeklyStats,
  getDashboardRecentStats as fetchDashboardRecentStats,
} from "../services/adminService.js";
import { getProductSummary as fetchProductSummary } from "../services/productService.js";
import { getCategorySummary as fetchCategorySummary } from "../services/categoryService.js";
import { getReviewSummary as fetchReviewSummary } from "../services/reviewService.js";
import { getOrderSummary as fetchOrderSummary } from "../services/orderService.js";
import { getDiscountSummary as fetchDiscountSummary } from "../services/discountService.js";
import { getUserSummary as fetchUserSummary } from "../services/userService.js";

import { handleError } from "../services/errorService.js";
import { generateProductDescription } from "../services/aiService.js";
import { processBulkImport } from "../services/bulkImportService.js";
import { parse } from "csv-parse/sync";
import fs from "node:fs";
import path from "node:path";
import AdmZip from "adm-zip";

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

    if (!csvFile || !csvFile.buffer || csvFile.size === 0) {
      throw new Error("CSV file is required and cannot be empty");
    }
    if (!zipFile || !zipFile.buffer || zipFile.size === 0) {
      throw new Error("ZIP file is required and cannot be empty");
    }

    const csvExt = path.extname(csvFile.originalname || "").toLowerCase();
    if (csvExt !== ".csv") {
      throw new Error("First file must be a .csv file");
    }

    const zipExt = path.extname(zipFile.originalname || "").toLowerCase();
    if (zipExt !== ".zip") {
      throw new Error("Second file must be a .zip file");
    }

    //extract ZIP contents
    let zip;
    try {
      zip = new AdmZip(zipFile.buffer);
    } catch {
      throw new Error(
        "Failed to read ZIP archive. Please ensure it is a valid .zip file",
      );
    }

    const zipEntries = zip.getEntries();
    const zipImageMap = new Map();
    for (const entry of zipEntries) {
      if (!entry.isDirectory) {
        const baseName = path.basename(entry.entryName).toLowerCase();
        zipImageMap.set(baseName, entry);
      }
    }

    //parse CSV
    let records;
    try {
      records = parse(csvFile.buffer, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });
    } catch (err) {
      throw new Error(`CSV parse error: ${err.message}`);
    }

    if (!Array.isArray(records) || records.length === 0) {
      throw new Error("CSV file contains no data rows");
    }

    // Process the import
    const result = await processBulkImport(records, zipImageMap);
    res.status(200).json(result);
  } catch (error) {
    return handleError(res, error, "Bulk import products");
  }
};

//dashboard endpoints
export const getDashboardKpis = async (req, res) => {
  try {
    const data = await fetchDashboardKpis(req.query.timeFilter);
    res.json(data);
  } catch (error) {
    return handleError(res, error, "Fetch dashboard KPIs");
  }
};

export const getDashboardWeeklyStats = async (req, res) => {
  try {
    const data = await fetchDashboardWeeklyStats();
    res.json(data);
  } catch (error) {
    return handleError(res, error, "Fetch dashboard weekly stats");
  }
};

export const getDashboardRecentStats = async (req, res) => {
  try {
    const data = await fetchDashboardRecentStats();
    res.json(data);
  } catch (error) {
    return handleError(res, error, "Fetch dashboard recent stats");
  }
};

//summary endpoints
export const getProductSummary = async (req, res) => {
  try {
    res.json(await fetchProductSummary());
  } catch (error) {
    return handleError(res, error, "Fetch product summary");
  }
};

export const getCategorySummary = async (req, res) => {
  try {
    res.json(await fetchCategorySummary());
  } catch (error) {
    return handleError(res, error, "Fetch category summary");
  }
};

export const getReviewSummary = async (req, res) => {
  try {
    res.json(await fetchReviewSummary());
  } catch (error) {
    return handleError(res, error, "Fetch review summary");
  }
};

export const getOrderSummary = async (req, res) => {
  try {
    res.json(await fetchOrderSummary());
  } catch (error) {
    return handleError(res, error, "Fetch order summary");
  }
};

export const getDiscountSummary = async (req, res) => {
  try {
    res.json(await fetchDiscountSummary());
  } catch (error) {
    return handleError(res, error, "Fetch discount summary");
  }
};

export const getUserSummary = async (req, res) => {
  try {
    res.json(await fetchUserSummary());
  } catch (error) {
    return handleError(res, error, "Fetch user summary");
  }
};
