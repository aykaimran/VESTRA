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

    const existingUser = await User.findOne({ where: { Email: email } });

    if (existingUser) {
      return res.status(409).json({ message: "Email already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const created = await User.create({
      Name: name,
      Email: email,
      Password: hashedPassword,
      Phone: phone || null,
      Address: address || null,
      City: city || null,
      State: state || null,
      "Postal Code": postalCode || null,
      Role: "customer",
    });

    res.status(201).json({
      message: "Signup successful",
      user: {
        id: created.Id,
        name,
        email,
        role: created.Role,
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

    const user = await User.findOne({ where: { Email: email } });

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.Password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    if (user.IsBlocked) {
      return res.status(403).json({ message: BLOCKED_MESSAGE });
    }

    const { Password, ...userWithoutPassword } = user.toJSON();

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
 * return:45
 * -- 200 OK: { user: { id, name, email, phone, address, city, state, postalCode } }
 * -- 401 Unauthorized: { message: "Account no longer exists" }
 * -- 500 Internal Server Error: { message: "Internal server error" }
 */
export const me = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ["Password"] },
    });

    if (!user) {
      return res.status(401).json({ message: "Account no longer exists" });
    }
    if (user.IsBlocked) {
      return res.status(403).json({ message: BLOCKED_MESSAGE });
    }

    res.json({ user });
  } catch (error) {
    console.error("Fetch profile error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
