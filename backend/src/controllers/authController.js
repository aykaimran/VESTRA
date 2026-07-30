/**
 * Authentication controllers handling user registration, login operations,
 * and profile detail retrieval and modification.
 */

import {
  signup as registerUser,
  login as authenticateUser,
  getProfile as fetchProfile,
  updateProfile as modifyProfile,
  GetOrCreateGoogleUser,
  validateUserStatus,
  requestPasswordReset,
  resetPassword as doResetPassword,
} from "../services/authService.js";
import { handleError, throwError } from "../services/errorService.js";
import {
  exchangeCodeForTokens,
  getGoogleUserInfo,
} from "../services/googleAuthService.js";
import { signToken } from "../config/jwt.js";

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

export const googleAuth = async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      throwError(400, "Authorization code is required");
    }
    const tokenData = await exchangeCodeForTokens(code); //exchange code with token from google
    //tokenData = { access_token, id_token, refresh_token, expires_in }

    const googleUser = await getGoogleUserInfo(tokenData.access_token); //get userinfo
    //googleUser = { id, email, name, picture, verified_email }
    const user = await GetOrCreateGoogleUser({
      //find or create user in database
      googleId: googleUser.id,
      email: googleUser.email,
      name: googleUser.name,
      picture: googleUser.picture,
    });
    validateUserStatus(user); //check if user is blocked

    const jwtToken = signToken(user);
    const userData = user.toJSON();

    res.json({
      message: "Google authentication successful",
      token: jwtToken,
      user: userData,
    });
  } catch (error) {
    return handleError(res, error, "Google Auth");
  }
};

export const forgotPassword = async (req, res) => {
  try {
    await requestPasswordReset(req.body.email);
    res.json({ message: "A reset link has been sent." });
  } catch (error) {
    return handleError(res, error, "Forgot password");
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { email, secret, newPassword } = req.body;
    await doResetPassword(email, secret, newPassword);
    res.json({ message: "Password updated successfully." });
  } catch (error) {
    return handleError(res, error, "Reset password");
  }
};
