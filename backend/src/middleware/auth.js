/**
 * Route guard for endpoints that require a signed-in user.
 *
 * Mount it before a handler (`router.get("/me", requireAuth, me)`) and the
 * request is rejected with a 401 unless it carries a valid, unexpired token in
 * an `Authorization: Bearer <token>` header.
 *
 * On success it attaches `req.user` = { id, email } taken from the token
 * payload. That payload is trusted only because the signature verified — it is
 * a snapshot from login time, not a database read. A handler that needs the
 * current record, or must reject users deleted since, should load the user
 * itself using `req.user.id`.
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
