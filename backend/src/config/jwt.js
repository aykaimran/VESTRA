/**
 * Signing and verification for the tokens issued at login. Reading the secret
 * at import time makes a missing JWT_SECRET a boot failure rather than a
 * surprise at the first login attempt.
 */

import jwt from "jsonwebtoken";
import config from "./config.js";

const { secret, expiresIn } = config.jwt;

export const signToken = (user) =>
  jwt.sign({ email: user.Email, role: user.Role ?? "customer" }, secret, {
    subject: String(user.Id),
    expiresIn,
  });

export const verifyToken = (token) => jwt.verify(token, secret);
