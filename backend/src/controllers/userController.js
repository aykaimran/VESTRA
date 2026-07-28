/**
 * Admin user controllers: the account list and the block switch.
 */

import * as userService from "../services/userService.js";

export const getUsers = async (req, res) => {
  try {
    const users = await userService.getUsers();
    res.json({ users });
  } catch (error) {
    console.error("Fetch users error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const updateUser = async (req, res) => {
  const { id } = req.params;
  const { isBlocked } = req.body;

  try {
    const user = await userService.updateUser(id, isBlocked, req.user.id);
    res.json({
      message: isBlocked ? "User blocked" : "User unblocked",
      user,
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ message: error.message });
    }
    console.error("Update user error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
