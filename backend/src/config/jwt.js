/**
 * Signing and verification for the tokens issued at login.
 *
 * Unlike db.js, JWT_SECRET deliberately has no fallback: a hard-coded default
 * would sign every deployment with a value that is public in the repo, letting
 * anyone mint a valid token. A missing secret is therefore a boot failure, not
 * a warning. Because config is read at import time, this must be imported only
 * after dotenv has run.
 */

import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN;

if (!JWT_SECRET) {
  throw new Error(
    "JWT_SECRET is not set. Add it to backend/.env. see .env.example for how to generate one."
  );
}

export const signToken = (user) => jwt.sign({ email: user.Email }, JWT_SECRET, { subject: String(user.Id), expiresIn: JWT_EXPIRES_IN, });

export const verifyToken = (token) => jwt.verify(token, JWT_SECRET);
