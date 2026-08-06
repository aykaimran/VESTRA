/**
 * Admin user controllers: the account list and the block switch.
 */

import {
  getUsers as fetchUsers,
  updateUser as modifyUser,
} from "../services/userService.js";
import { handleError } from "../services/errorService.js";
import { buildPage } from "../utils/paginate.js";
import config from "../config/config.js";

const MAX_LIMIT = config.pagination.maxLimit;

export const getUsers = async (req, res) => {
  try {
    const pagination = req.body?.pagination || {};
    const cursor = Number(pagination.cursor ?? req.body?.cursor ?? 0);
    const limit = Math.min(
      Math.max(Number(pagination.limit ?? req.body?.limit ?? MAX_LIMIT), 1),
      MAX_LIMIT,
    );
    const search = req.body?.search ?? "";
    const isBlocked = req.body?.isBlocked ?? undefined;
    const role = req.body?.role ?? undefined;
    const { rows, total } = await fetchUsers({
      cursor,
      limit,
      search,
      isBlocked,
      role,
    });
    res.json(buildPage(rows, limit, total));
  } catch (error) {
    return handleError(res, error, "Fetch users");
  }
};

export const updateUser = async (req, res) => {
  const { id } = req.params;
  const { isBlocked } = req.body;

  try {
    const user = await modifyUser(id, isBlocked, req.user.id);
    res.json({
      message: isBlocked ? "User blocked" : "User unblocked",
      user,
    });
  } catch (error) {
    return handleError(res, error, "Update user");
  }
};
