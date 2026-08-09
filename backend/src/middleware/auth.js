/**
 * Authentication & Authorization Middleware
 * Parses JWT tokens and enforces role-based access control for protected routes.
 * Routes are protected based on role mappings defined in ROUTE_ROLE_MAP.
 */

import { verifyToken } from "../config/jwt.js";
import { USER_ROLES } from "../constants/index.js";

const ROUTE_ROLE_MAP = {
  "/admin": [USER_ROLES.ADMIN],
  "/orders": [USER_ROLES.CUSTOMER, USER_ROLES.ADMIN],
  "/auth/me": [USER_ROLES.CUSTOMER, USER_ROLES.ADMIN],
  "/reviews": [USER_ROLES.CUSTOMER, USER_ROLES.ADMIN],
};

export const authParser = (req, res, next) => {
  try {
    const [scheme, token] = (req.headers.authorization || "").split(" ");

    if (
      scheme === "Bearer" &&
      token &&
      token !== "null" &&
      token !== "undefined"
    ) {
      try {
        const payload = verifyToken(token);
        if (payload?.role) {
          req.user = {
            id: Number(payload.sub),
            email: payload.email,
            role: payload.role,
          };
        }
      } catch (error) {
        return res.status(401).json({ message: "Invalid or expired token" });
      }
    }
    next();
  } catch (error) {
    next(error);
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
      if (!req.user) {
        return res.status(401).json({ message: "Authentication required" });
      }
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
