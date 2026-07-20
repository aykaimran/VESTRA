/**
 * Authentication controllers: signup, login, and current-user lookup.
 * Login issues a JWT; signup is deliberately token-free.
 */

import bcrypt from "bcryptjs";
import { User } from "../models/index.js";
import { signToken } from "../config/jwt.js";

const SALT_ROUNDS = 10;

export const signup = async (req, res) => {
  try {
    const { name, email, password, phone, address, city, state, postalCode } = req.body;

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
    });

    res.status(201).json({
      message: "Signup successful",
      user: {
        id: created.Id,
        name,
        email,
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
    const { Password, ...userWithoutPassword } = user.toJSON();

    res.json({
      message: "Login successful",
      token: signToken(user),
      user: userWithoutPassword
    });

  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const me = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ["Password"] },
    });

    if (!user) {
      return res.status(401).json({ message: "Account no longer exists" });
    }
    res.json({ user });

  } catch (error) {
    console.error("Fetch profile error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
