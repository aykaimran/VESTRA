/**
 * Authentication controllers handling user registration, login operations,
 * and profile detail retrieval and modification.
 */

import {
  signup as registerUser,
  login as authenticateUser,
  getProfile as fetchProfile,
  updateProfile as modifyProfile,
} from "../services/authService.js";
import { handleError } from "../services/errorService.js";

export const signup = async (req, res) => {
  try {
    const user = await registerUser(req.body);
    res.status(201).json({
      message: "Signup successful",
      user,
    });
  } catch (error) {
    return handleError(res, error, "Signup");
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const data = await authenticateUser(email, password);
    res.json({
      message: "Login successful",
      token: data.token,
      user: data.user,
    });
  } catch (error) {
    return handleError(res, error, "Login");
  }
};

export const me = async (req, res) => {
  try {
    const user = await fetchProfile(req.user.id);
    res.json({ user });
  } catch (error) {
    return handleError(res, error, "Fetch profile");
  }
};

export const updateProfile = async (req, res) => {
  try {
    const user = await modifyProfile(req.user.id, req.body);
    res.json({
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    return handleError(res, error, "Update profile");
  }
};
