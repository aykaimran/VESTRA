/**
 * Admin category controllers: the shoppable groups the catalogue is filed into.
 *
 * Products point here through `Products`.`CategoryId`, so a rename needs no
 * follow-up write — the products come along with it.
 */

import { QueryTypes } from "sequelize";

import sequelize from "../config/db.js";

const CATEGORY_SELECT = `
  SELECT
    c.Id AS id,
    c.Name AS name,
    c.Description AS description,
    c.IsVisible AS isVisible,
    c.createdAt,
    c.updatedAt,
    COUNT(p.Id) AS productCount
  FROM Categories c
  LEFT JOIN Products p ON p.CategoryId = c.Id
`;

const LIST_SQL = `${CATEGORY_SELECT} GROUP BY c.Id ORDER BY c.Name ASC`;

const ONE_SQL = `${CATEGORY_SELECT} WHERE c.Id = :id GROUP BY c.Id`;

const shape = (row) => ({
  ...row,
  isVisible: Boolean(row.isVisible),
  productCount: Number(row.productCount),
});

const readBack = async (id) => {
  const [row] = await sequelize.query(ONE_SQL, {
    replacements: { id },
    type: QueryTypes.SELECT,
  });
  return row ? shape(row) : null;
};

const isDuplicateName = (error) =>
  error?.original?.code === "ER_DUP_ENTRY" ||
  error?.parent?.code === "ER_DUP_ENTRY";

export const getCategories = async (req, res) => {
  try {
    const rows = await sequelize.query(LIST_SQL, { type: QueryTypes.SELECT });

    res.json({ categories: rows.map(shape) });
  } catch (error) {
    console.error("Fetch categories error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const createCategory = async (req, res) => {
  const body = req.body;

  try {
    const [id] = await sequelize.query(
      `INSERT INTO Categories (Name, Description, IsVisible)
       VALUES (:name, :description, :isVisible)`,
      {
        replacements: {
          name: body.name,
          description: body.description || null,
          isVisible: body.isVisible,
        },
        type: QueryTypes.INSERT,
      },
    );

    res.status(201).json({
      message: "Category created",
      category: await readBack(id),
    });
  } catch (error) {
    if (isDuplicateName(error)) {
      return res
        .status(409)
        .json({ message: `There is already a category called ${body.name}` });
    }
    console.error("Create category error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const COLUMN_OF = {
  name: "Name",
  description: "Description",
  isVisible: "IsVisible",
};

export const updateCategory = async (req, res) => {
  const { id } = req.params;

  try {
    const existing = await readBack(id);
    if (!existing)
      return res.status(404).json({ message: "Category not found" });

    const changes = { ...req.body };
    const fields = Object.keys(changes).filter((key) => key in COLUMN_OF);
    if (fields.length === 0)
      return res
        .status(400)
        .json({ message: "Send at least one field to change" });
    await sequelize.query(
      `UPDATE Categories SET ${fields
        .map((key) => `${COLUMN_OF[key]} = :${key}`)
        .join(", ")} WHERE Id = :id`,
      {
        replacements: { ...changes, id },
        type: QueryTypes.UPDATE,
      },
    );

    res.json({ message: "Category updated", category: await readBack(id) });
  } catch (error) {
    if (isDuplicateName(error)) {
      return res.status(409).json({
        message: `There is already a category called ${req.body.name}`,
      });
    }
    console.error("Update category error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteCategory = async (req, res) => {
  const { id } = req.params;

  try {
    const existing = await readBack(id);
    if (!existing)
      return res.status(404).json({ message: "Category not found" });

    if (existing.productCount > 0) {
      return res.status(409).json({
        message:
          `${existing.name} still has ${existing.productCount} ` +
          `${existing.productCount === 1 ? "product" : "products"} in it. ` +
          `Move them to another category first.`,
      });
    }

    await sequelize.query(`DELETE FROM Categories WHERE Id = :id`, {
      replacements: { id },
      type: QueryTypes.DELETE,
    });

    res.json({ message: "Category deleted" });
  } catch (error) {
    console.error("Delete category error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
