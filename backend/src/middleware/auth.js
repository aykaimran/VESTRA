/**
 * Authentication & Authorization Middleware
 * Parses JWT tokens and enforces role-based access control for protected routes.
 * Routes are protected based on role mappings defined in ROUTE_ROLE_MAP.
 */

import { verifyToken } from "../config/jwt.js";

const ROUTE_ROLE_MAP = {
  "/admin": ["admin"],
  "/orders": ["customer", "admin"],
  "/auth/me": ["customer", "admin"],
  "/reviews": ["customer", "admin"],
};

export const authParser = (req, res, next) => {
  try {
    const [scheme, token] = (req.headers.authorization || "").split(" ");

    if (scheme === "Bearer" && token) {
      const payload = verifyToken(token);
      if (payload.role) {
        req.user = {
          id: Number(payload.sub),
          email: payload.email,
          role: payload.role,
        };
      }
    }
    next();
  } catch (error) {
    throw error;
  }
};

const getApiPath = (url) => {
  const path = url.split("?")[0];
  const apiIndex = path.indexOf("/api");
  return apiIndex !== -1 ? path.slice(apiIndex + 4) : path;
};

export const authorize = (req, res, next) => {
  try {
    const path = getApiPath(req.originalUrl);
    const matchedPrefix = Object.keys(ROUTE_ROLE_MAP).find(
      (prefix) => path === prefix || path.startsWith(prefix + "/"),
    );

    if (matchedPrefix) {
      const allowedRoles = ROUTE_ROLE_MAP[matchedPrefix];
      if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ message: "Access denied" });
      }
    }
    next();

  } catch (error) {
    throw error;
  }
};