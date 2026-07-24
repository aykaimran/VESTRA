/**
 * Admin user controllers: the account list and the block switch.
 *
 * Column names and table name match the seed.js schema:
 * Table: Users (plural), all columns lowercase camelCase.
 */

import { QueryTypes } from "sequelize";

import sequelize from "../config/db.js";

const USER_SELECT = `
  SELECT
    u.id AS id,
    u.name AS name,
    u.email AS email,
    u.phone AS phone,
    u.address AS address,
    u.city AS city,
    u.state AS state,
    u.postalCode AS postalCode,
    u.role AS role,
    u.isBlocked AS isBlocked,
    COUNT(o.id) AS orderCount,
    COALESCE(SUM(o.totalAmount), 0) AS totalSpend
  FROM Users u
  LEFT JOIN Orders o ON o.userId = u.id
`;

const LIST_SQL = `${USER_SELECT} GROUP BY u.id ORDER BY u.id DESC`;

const ONE_SQL = `${USER_SELECT} WHERE u.id = :id GROUP BY u.id`;

const shape = (row) => ({
  ...row,
  isBlocked: Boolean(row.isBlocked),
  orderCount: Number(row.orderCount),
  totalSpend: Number(row.totalSpend),
});

const readBack = async (id) => {
  const [row] = await sequelize.query(ONE_SQL, {
    replacements: { id },
    type: QueryTypes.SELECT,
  });
  return row ? shape(row) : null;
};

export const getUsers = async (req, res) => {
  try {
    const rows = await sequelize.query(LIST_SQL, { type: QueryTypes.SELECT });

    res.json({ users: rows.map(shape) });
  } catch (error) {
    console.error("Fetch users error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const updateUser = async (req, res) => {
  const { id } = req.params;
  const { isBlocked } = req.body;

  try {
    const existing = await readBack(id);
    if (!existing) return res.status(404).json({ message: "User not found" });
    if (Number(id) === req.user.id) {
      return res
        .status(409)
        .json({ message: "You cannot block your own account" });
    }

    await sequelize.query(
      `UPDATE Users SET isBlocked = :isBlocked WHERE id = :id`,
      {
        replacements: { isBlocked, id },
        type: QueryTypes.UPDATE,
      },
    );

    res.json({
      message: isBlocked ? "User blocked" : "User unblocked",
      user: await readBack(id),
    });
  } catch (error) {
    console.error("Update user error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
