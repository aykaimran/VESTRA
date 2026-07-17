/**
 * Signing and verification for the tokens issued at login.
 *
 * Both the secret and the lifetime come from config.js. Reading `secret` here
 * at import time is what makes a missing JWT_SECRET a boot failure rather than
 * a surprise at the first login attempt.
 */

import jwt from "jsonwebtoken";
import config from "./config.js";

const { secret, expiresIn } = config.jwt;

export const signToken = (user) =>
  jwt.sign({ email: user.Email }, secret, {
    subject: String(user.Id),
    expiresIn,
  });

export const verifyToken = (token) => jwt.verify(token, secret);
