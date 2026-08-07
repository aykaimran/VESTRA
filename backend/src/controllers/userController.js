/**
 * Admin user controllers: the account list and the block switch.
 */

import {
  getUsers as fetchUsers,
  updateUser as modifyUser,
} from "../services/userService.js";
import { handleError } from "../services/errorService.js";
import { buildPage } from "../utils/paginate.js";

export const getUsers = async (req, res) => {
  try {
    const { cursor, limit } = req.body.pagination;
    const { search = "", isBlocked, role } = req.body;
    const { rows, total } = await fetchUsers(
      cursor,
      limit,
      search,
      role === "all" ? undefined : role,
    );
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
