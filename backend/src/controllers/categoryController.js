/**
 * Admin category controllers: the shoppable groups the catalogue is filed into.
 */

import {
  getCategories as fetchCategories,
  createCategory as insertCategory,
  updateCategory as modifyCategory,
  deleteCategory as removeCategory,
} from "../services/categoryService.js";
import { handleError } from "../services/errorService.js";
import { buildPage } from "../utils/paginate.js";
import config from "../config/config.js";

const MAX_LIMIT = config.pagination.maxLimit;

export const getCategories = async (req, res) => {
  try {
    const pagination = req.body?.pagination || {};
    const cursor = Number(pagination.cursor ?? req.body?.cursor ?? 0);
    const limit = Math.min(
      Math.max(Number(pagination.limit ?? req.body?.limit ?? MAX_LIMIT), 1),
      MAX_LIMIT,
    );
    const search = req.body?.search ?? "";
    const { rows, total } = await fetchCategories({ cursor, limit, search });
    res.json(buildPage(rows, limit, total));
  } catch (error) {
    return handleError(res, error, "Fetch categories");
  }
};

export const createCategory = async (req, res) => {
  try {
    const category = await insertCategory(req.body);
    res.status(201).json({
      message: "Category created",
      category,
    });
  } catch (error) {
    return handleError(res, error, "Create category");
  }
};

export const updateCategory = async (req, res) => {
  try {
    const category = await modifyCategory(req.params.id, req.body);
    res.json({
      message: "Category updated",
      category,
    });
  } catch (error) {
    return handleError(res, error, "Update category");
  }
};

export const deleteCategory = async (req, res) => {
  try {
    await removeCategory(req.params.id);
    res.json({ message: "Category deleted" });
  } catch (error) {
    return handleError(res, error, "Delete category");
  }
};
