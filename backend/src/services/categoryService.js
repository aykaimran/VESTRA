/**
 * Category service containing database query operations for shop categories,
 * including creating, updating, listing, and deleting category items.
 */

import { QueryTypes } from "sequelize";
import sequelize from "../config/db.js";
import { throwError } from "./errorService.js";

const CATEGORY_SELECT = `
  SELECT
    c.id AS id,
    c.name AS name,
    c.description AS description,
    c.isVisible AS isVisible,
    c.createdAt,
    c.updatedAt,
    COUNT(DISTINCT p.id) AS productCount,
    COALESCE(AVG(r.rating), 0) AS avgRating
  FROM Categories c
  LEFT JOIN Products p ON p.categoryId = c.id
  LEFT JOIN Reviews r ON r.productId = p.id AND r.isDeleted = 0
`;

const LIST_SQL = `${CATEGORY_SELECT} GROUP BY c.id ORDER BY c.name ASC`;
const ONE_SQL = `${CATEGORY_SELECT} WHERE c.id = :id GROUP BY c.id`;

const shape = (row) => ({
  ...row,
  isVisible: Boolean(row.isVisible),
  productCount: Number(row.productCount),
  avgRating: Number(row.avgRating || 0),
});

const isDuplicateName = (error) =>
  error?.original?.code === "ER_DUP_ENTRY" ||
  error?.parent?.code === "ER_DUP_ENTRY";

const getCategoryById = async (id) => {
  const [row] = await sequelize.query(ONE_SQL, {
    replacements: { id },
    type: QueryTypes.SELECT,
  });
  return row ? shape(row) : null;
};

const getCategories = async () => {
  const rows = await sequelize.query(LIST_SQL, { type: QueryTypes.SELECT });
  return rows.map(shape);
};

const createCategory = async (body) => {
  try {
    const [id] = await sequelize.query(
      `INSERT INTO Categories (name, description, isVisible)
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
    return await getCategoryById(id);
  } catch (error) {
    if (isDuplicateName(error)) {
      throwError(409, `There is already a category called ${body.name}`);
    }
    throw error;
  }
};

const COLUMN_OF = {
  name: "name",
  description: "description",
  isVisible: "isVisible",
};

const updateCategory = async (id, body) => {
  const existing = await getCategoryById(id);
  if (!existing) throwError(404, "Category not found");

  const fields = Object.keys(body).filter((key) => key in COLUMN_OF);
  if (fields.length === 0) throwError(400, "Send at least one field to change");

  try {
    await sequelize.query(
      `UPDATE Categories SET ${fields
        .map((key) => `${COLUMN_OF[key]} = :${key}`)
        .join(", ")} WHERE id = :id`,
      {
        replacements: { ...body, id },
        type: QueryTypes.UPDATE,
      },
    );
    return await getCategoryById(id);
  } catch (error) {
    if (isDuplicateName(error)) {
      throwError(409, `There is already a category called ${body.name}`);
    }
    throw error;
  }
};

const deleteCategory = async (id) => {
  const existing = await getCategoryById(id);
  if (!existing) throwError(404, "Category not found");

  if (existing.productCount > 0) {
    throwError(
      409,
      `${existing.name} still has ${existing.productCount} ` +
        `${existing.productCount === 1 ? "product" : "products"} in it. ` +
        `Move them to another category first.`,
    );
  }

  await sequelize.query(`DELETE FROM Categories WHERE id = :id`, {
    replacements: { id },
    type: QueryTypes.DELETE,
  });

  return true;
};

const getCategoryMap = async () => {
  const categories = await getCategories();
  const categoryMap = new Map();
  categories.forEach((c) => {
    categoryMap.set(c.name.toLowerCase(), c.id);
  });
  return categoryMap;
};

export {
  getCategoryById,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getCategoryMap,
};
