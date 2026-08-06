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

const getUsers = async ({
  cursor = 0,
  limit = 20,
  search = "",
  isBlocked,
  role: roleFilter,
} = {}) => {
  const conditions = ["u.id > :cursor"];
  const replacements = { cursor, limit: limit + 1 };

  if (search) {
    conditions.push("(u.name LIKE :search OR u.email LIKE :search)");
    replacements.search = `%${search}%`;
  }
  if (isBlocked !== undefined && isBlocked !== null) {
    conditions.push("u.isBlocked = :isBlocked");
    replacements.isBlocked = isBlocked ? 1 : 0;
  }
  if (roleFilter) {
    conditions.push("u.role = :role");
    replacements.role = roleFilter;
  }

  const whereClause = `WHERE ${conditions.join(" AND ")}`;
  const countReplacements = { ...replacements };
  delete countReplacements.limit;

  const [[{ total }], rows] = await Promise.all([
    sequelize
      .query(`${USER_SELECT} ${whereClause} GROUP BY u.id`, {
        replacements: countReplacements,
        type: QueryTypes.SELECT,
      })
      .then((r) => [{ total: r.length }]),
    sequelize.query(
      `${USER_SELECT} ${whereClause} GROUP BY u.id ORDER BY u.id ASC LIMIT :limit`,
      { replacements, type: QueryTypes.SELECT },
    ),
  ]);

  return { rows: rows.map(shape), total };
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

export { getUserById, getUsers, updateUser };
