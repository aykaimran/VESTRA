/**
 * Route guard for endpoints that require a signed-in user: rejects with a 401
 * unless the request carries a valid `Authorization: Bearer <token>` header,
 * and on success attaches `req.user` = { id, email } from the token payload.
 */

import { verifyToken } from "../config/jwt.js";

export const requireAuth = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    const payload = verifyToken(token);
    req.user = { id: Number(payload.sub), email: payload.email };
    next();
  } catch (error) {
    const message = error.name === "TokenExpiredError" ? "Session expired, please log in again" : "Invalid token";
    res.status(401).json({ message });
  }
};
