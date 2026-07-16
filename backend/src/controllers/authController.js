/**
 * @file Request handlers for the authentication endpoints.
 *
 * Both handlers map the API's camelCase JSON onto the User model's capitalised
 * column names, which mirror the existing database schema.
 *
 * Note that these endpoints do not issue a session token or JWT — login returns
 * the user record and the frontend keeps it in localStorage. Nothing on the
 * server is protected yet, so any future authenticated route needs a real token
 * flow added here first.
 */

import bcrypt from "bcryptjs";
import { User } from "../models/index.js";

/** Cost factor for bcrypt hashing. Higher is slower to compute and to attack. */
const SALT_ROUNDS = 10;

/**
 * Registers a new user.
 *
 * Expects a JSON body of { name, email, password } plus the optional profile
 * fields phone, address, city, state and postalCode. The password is hashed
 * before it is stored, and the response never echoes it back.
 *
 * @param {import("express").Request} req
 * @param {import("express").Response} res
 * @returns {Promise<void>} 201 with the created user, 400 if a required field
 *   is missing, 409 if the email is taken, 500 on an unexpected error.
 */
export const signup = async (req, res) => {
  try {
    const { name, email, password, phone, address, city, state, postalCode } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }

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

/**
 * Authenticates a user with email and password.
 *
 * A missing user and a wrong password deliberately return the same 401 message,
 * so the response cannot be used to discover which emails are registered.
 *
 * @param {import("express").Request} req
 * @param {import("express").Response} res
 * @returns {Promise<void>} 200 with the user (password stripped), 400 if a
 *   field is missing, 401 on bad credentials, 500 on an unexpected error.
 */
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ where: { Email: email } });

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.Password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Destructured only to drop the hash from the response payload.
    const { Password, ...userWithoutPassword } = user.toJSON();

    res.json({
      message: "Login successful",
      user: userWithoutPassword
    });

  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
