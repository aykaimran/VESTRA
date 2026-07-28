/**
 * Admin category controllers: the shoppable groups the catalogue is filed into.
 */

import * as categoryService from "../services/categoryService.js";

export const getCategories = async (req, res) => {
  try {
    const categories = await categoryService.getCategories();
    res.json({ categories });
  } catch (error) {
    console.error("Fetch categories error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const createCategory = async (req, res) => {
  try {
    const category = await categoryService.createCategory(req.body);
    res.status(201).json({
      message: "Category created",
      category,
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error("Create category error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const category = await categoryService.updateCategory(req.params.id, req.body);
    res.json({
      message: "Category updated",
      category,
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error("Update category error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    await categoryService.deleteCategory(req.params.id);
    res.json({ message: "Category deleted" });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error("Delete category error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
