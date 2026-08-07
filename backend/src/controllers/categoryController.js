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

export const getCategories = async (req, res) => {
  try {
    const { cursor, limit } = req.body.pagination;
    const search = req.body.search || "";
    const { rows, total } = await fetchCategories(cursor, limit, search);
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
