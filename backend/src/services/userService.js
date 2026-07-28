/**
 * User service containing database operations for retrieving user accounts,
 * fetching details of a user by ID, and blocking/unblocking accounts.
 */

import { QueryTypes } from "sequelize";
import sequelize from "../config/db.js";
import { throwError } from "./errorService.js";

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
    u.lastOrderDate AS lastOrderDate,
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

const getUserById = async (id) => {
  const [row] = await sequelize.query(ONE_SQL, {
    replacements: { id },
    type: QueryTypes.SELECT,
  });
  return row ? shape(row) : null;
};

const getUsers = async () => {
  const rows = await sequelize.query(LIST_SQL, { type: QueryTypes.SELECT });
  return rows.map(shape);
};

const updateUser = async (id, isBlocked, currentUserId) => {
  const existing = await getUserById(id);
  if (!existing) throwError(404, "User not found");

  if (Number(id) === currentUserId) {
    throwError(409, "You cannot block your own account");
  }

  await sequelize.query(
    `UPDATE Users SET isBlocked = :isBlocked WHERE id = :id`,
    {
      replacements: { isBlocked, id },
      type: QueryTypes.UPDATE,
    },
  );

  return await getUserById(id);
};

export {
  getUserById,
  getUsers,
  updateUser,
};
