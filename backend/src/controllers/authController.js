/**
 *
 * The handlers map the API's camelCase JSON onto the User model's capitalised
 * column names, which mirror the existing database schema.
 *
 * `login` issues a JWT that the client sends back as `Authorization: Bearer
 * <token>` to reach protected routes (see middleware/auth.js). `signup` stays
 * deliberately token-free: creating an account is not signing in here, and the
 * frontend sends a new user to /login afterwards.
 */

import bcrypt from "bcryptjs";
import { User } from "../models/index.js";
import { signToken } from "../config/jwt.js";

const SALT_ROUNDS = 10;

/**
 * Registers a new user.
 *
 * Expects a JSON body of { name, email, password } plus the optional profile
 * fields phone, address, city, state and postalCode. The password is hashed
 * before it is stored, and the response never echoes it back.
 *
 * Shape and length are already guaranteed by validate(signupSchema) on the
 * route, so nothing is re-checked here. Uniqueness still is: only the database
 * can answer that.
 */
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

/**
 * Authenticates a user with email and password, returning a signed JWT.
 *
 * validate(loginSchema) guarantees both fields are present before this runs. It
 * deliberately does not enforce the signup password rules — see schemas.js.
 *
 * A missing user and a wrong password deliberately return the same 401 message,
 * so the response cannot be used to discover which emails are registered.
 *
 * The token is returned in the JSON body rather than set as a cookie, which
 * keeps the API stateless and CORS-simple but means the client stores it — see
 * the frontend's api/auth.js.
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

/**
 * Returns the signed-in user's own record.
 *
 * Reached only through requireAuth, so `req.user.id` comes from a verified
 * token. The record is re-read here rather than taken from the token payload:
 * the token is a snapshot from login and may name a user who has since been
 * deleted, or carry a stale name or address.
 */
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
