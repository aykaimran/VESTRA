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
    COALESCE(SUM(o.totalAmount), 0) AS totalSpend,
    (SELECT COUNT(*) FROM Reviews r WHERE r.userId = u.id) AS reviewCount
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
  reviewCount: Number(row.reviewCount || 0),
});

const getUserById = async (id) => {
  const [row] = await sequelize.query(ONE_SQL, {
    replacements: { id },
    type: QueryTypes.SELECT,
  });
  return row ? shape(row) : null;
};

const getUsers = async (cursor, limit = 20, search = "", role) => {
  const conditions = ["u.id > :cursor"];
  const replacements = { cursor: Number(cursor || 0), limit: Number(limit) + 1 };

  if (search) {
    conditions.push("(u.name LIKE :search OR u.email LIKE :search)");
    replacements.search = `%${search}%`;
  }

  if (role) {
    conditions.push("u.role = :role");
    replacements.role = role;
  }

  const whereClause = `WHERE ${conditions.join(" AND ")}`;

  const rows = await sequelize.query(
    `${USER_SELECT} ${whereClause} GROUP BY u.id ORDER BY u.id ASC LIMIT :limit`,
    { replacements, type: QueryTypes.SELECT },
  );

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


/**
 * Returns overview statistics for the Users page summary cards.
 */
const getUserSummary = async () => {
  const [[row]] = await Promise.all([
    sequelize.query(
      `SELECT
         COUNT(*) AS accounts,
         SUM(CASE WHEN isBlocked = 0 THEN 1 ELSE 0 END) AS activeAccounts,
         SUM(CASE WHEN isBlocked = 1 THEN 1 ELSE 0 END) AS blockedAccounts,
         SUM(CASE WHEN (SELECT COUNT(*) FROM Orders o WHERE o.userId = u.id) = 0 THEN 1 ELSE 0 END) AS neverOrdered
       FROM Users u
       WHERE u.role = 'customer'`,
      { type: QueryTypes.SELECT },
    ),
  ]);

  return {
    accounts: Number(row.accounts),
    activeAccounts: Number(row.activeAccounts),
    blockedAccounts: Number(row.blockedAccounts),
    neverOrdered: Number(row.neverOrdered),
  };
};

export { getUserById, getUsers, updateUser, getUserSummary };

