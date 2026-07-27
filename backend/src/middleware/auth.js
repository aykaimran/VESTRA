/**
 * Route guards. `requireAuth` rejects with a 401 unless the request carries a
 * valid `Authorization: Bearer <token>` header, and on success attaches
 */

import { verifyToken } from "../config/jwt.js";

export const requireAuth = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");

  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    const payload = verifyToken(token);

    if (!payload.role) {
      return res.status(401).json({
        message: "Invalid token: role is missing. Please log in again.",
      });
    }

    req.user = {
      id: Number(payload.sub),
      email: payload.email,
      role: payload.role,
    };
    next();
  } catch (error) {
    const message =
      error.name === "TokenExpiredError"
        ? "Session expired, please log in again"
        : "Invalid token";
    res.status(401).json({ message });
  }
};

export const requireAdmin = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
};
