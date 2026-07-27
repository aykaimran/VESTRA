/**
 * Authentication controllers: signup, login, and current-user lookup.
 * Login issues a JWT; signup is deliberately token-free.
 */

import bcrypt from "bcryptjs";
import { User } from "../models/index.js";
import { signToken } from "../config/jwt.js";

const SALT_ROUNDS = 10;

const BLOCKED_MESSAGE =
  "Your account has been blocked. Please contact support.";

/**
 * Creates a new user with the provided details, hashes the password using bcrypt,
 * and returns the created user data without the password field.
 *
 * args:
 * -- name (string) - User's full name
 * -- email (string) - User's email address (must be unique)
 * -- password (string) - User's plain text password (will be hashed)
 * -- phone (string, optional) - User's phone number
 * -- address (string, optional) - User's street address
 * -- city (string, optional) - User's city
 * -- state (string, optional) - User's state
 * -- postalCode (string, optional) - User's postal code
 *
 * return:
 * -- 201 Created: { message, user: { id, name, email, phone, address, city, state, postalCode } }
 * -- 409 Conflict: { message: "Email already registered" }
 * -- 500 Internal Server Error: { message: "Internal server error" }
 */
export const signup = async (req, res) => {
  try {
    const { name, email, password, phone, address, city, state, postalCode } =
      req.body;

    const existingUser = await User.findOne({ where: { email } });

    if (existingUser) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const created = await User.create({
      name,
      email,
      password: hashedPassword,
      phone: phone || null,
      address: address || null,
      city: city || null,
      state: state || null,
      postalCode: postalCode || null,
      role: "customer",
    });

    res.status(201).json({
      message: "Signup successful",
      user: {
        id: created.id,
        name,
        email,
        role: created.role,
        phone: phone || null,
        address: address || null,
        city: city || null,
        state: state || null,
        postalCode: postalCode || null,
      },
    });
  } catch (error) {
    console.error("Signup error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * Authenticates a user and issues a JWT token.
 *
 * args:
 * -- email (string) - User's email address
 * -- password (string) - User's plain text password
 *
 * return:
 * -- 200 OK: { message: "Login successful", token: string, user: { id, name, email, ... } }
 * -- 401 Unauthorized: { message: "Invalid email or password" }
 * -- 500 Internal Server Error: { message: "Internal server error" }
 */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ where: { email } });

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    if (user.isBlocked) {
      return res.status(403).json({ message: BLOCKED_MESSAGE });
    }

    const { password: _pw, ...userWithoutPassword } = user.toJSON();

    res.json({
      message: "Login successful",
      token: signToken(user),
      user: userWithoutPassword,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * Retrieves the currently authenticated user's profile.
 *
 * args:
 * -- None (uses authenticated user from JWT token)
 *
 * return:
 * -- 200 OK: { user: { id, name, email, phone, address, city, state, postalCode } }
 * -- 401 Unauthorized: { message: "Account no longer exists" }
 * -- 500 Internal Server Error: { message: "Internal server error" }
 */
export const me = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ["password"] },
    });

    if (!user) {
      return res.status(401).json({ message: "Account no longer exists" });
    }
    if (user.isBlocked) {
      return res.status(403).json({ message: BLOCKED_MESSAGE });
    }

    res.json({ user });
  } catch (error) {
    console.error("Fetch profile error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * Updates the currently authenticated user's profile details.
 */
export const updateProfile = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      address,
      city,
      state,
      postalCode,
      currentPassword,
      newPassword,
    } = req.body;

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(401).json({ message: "Account no longer exists" });
    }
    if (user.isBlocked) {
      return res.status(403).json({ message: BLOCKED_MESSAGE });
    }

    // Check if email changed and is taken
    if (email && email !== user.email) {
      const emailTaken = await User.findOne({ where: { email } });
      if (emailTaken) {
        return res.status(409).json({ message: "Email already in use" });
      }
      user.email = email;
    }

    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone || null;
    if (address !== undefined) user.address = address || null;
    if (city !== undefined) user.city = city || null;
    if (state !== undefined) user.state = state || null;
    if (postalCode !== undefined) user.postalCode = postalCode || null;

    // Password change logic
    if (newPassword) {
      if (user.password) {
        if (!currentPassword) {
          return res
            .status(400)
            .json({
              message: "Current password is required to change password",
            });
        }
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
          return res
            .status(400)
            .json({ message: "Incorrect current password" });
        }
      }

      // Enforce strong password rules
      const hasMinLength = newPassword.length >= 8;
      const hasUpperCase = /[A-Z]/.test(newPassword);
      const hasLowerCase = /[a-z]/.test(newPassword);
      const hasNumber = /\d/.test(newPassword);
      const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};:'"\\|,.<>\/?]/.test(
        newPassword,
      );

      if (
        !hasMinLength ||
        !hasUpperCase ||
        !hasLowerCase ||
        !hasNumber ||
        !hasSpecialChar
      ) {
        return res.status(400).json({
          message:
            "Password must be at least 8 characters and contain at least 1 uppercase, 1 lowercase, 1 number, and 1 special character",
        });
      }

      user.password = await bcrypt.hash(newPassword, SALT_ROUNDS);
    }

    await user.save();

    const { password: _pw, ...userWithoutPassword } = user.toJSON();

    res.json({
      message: "Profile updated successfully",
      user: userWithoutPassword,
    });
  } catch (error) {
    console.error("Update profile error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
