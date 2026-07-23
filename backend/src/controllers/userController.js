/**
 * Admin user controllers: the account list and the block switch.
 *
 */

import { QueryTypes } from "sequelize";

import sequelize from "../config/db.js";

const USER_SELECT = `
  SELECT
    u.Id AS id,
    u.Name AS name,
    u.Email AS email,
    u.Phone AS phone,
    u.Address AS address,
    u.City AS city,
    u.State AS state,
    u.\`Postal Code\` AS postalCode,
    u.Role AS role,
    u.IsBlocked AS isBlocked,
    COUNT(o.Id) AS orderCount,
    COALESCE(SUM(o.TotalAmount), 0) AS totalSpend
  FROM User u
  LEFT JOIN Orders o ON o.UserId = u.Id
`;

const LIST_SQL = `${USER_SELECT} GROUP BY u.Id ORDER BY u.Id DESC`;

const ONE_SQL = `${USER_SELECT} WHERE u.Id = :id GROUP BY u.Id`;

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
      `UPDATE User SET IsBlocked = :isBlocked WHERE Id = :id`,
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
