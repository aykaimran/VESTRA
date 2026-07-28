/**
 * Global and route guards authentication & authorization middleware.
 */

import { verifyToken } from "../config/jwt.js";
import config from "../config/config.js";

const API_PREFIX = config.api.prefix;
const ROUTE_ROLE_MAP = {
  [`${API_PREFIX}/admin`]: ["admin"],
  [`${API_PREFIX}/orders`]: ["customer", "admin"],
  [`${API_PREFIX}/auth/me`]: ["customer", "admin"],
};

export const authParser = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");

  if (scheme === "Bearer" && token) {
    try {
      const payload = verifyToken(token);
      if (payload.role) {
        req.user = {
          id: Number(payload.sub),
          email: payload.email,
          role: payload.role,
        };
      }
    } catch (error) {
      req.tokenError = error;
    }
  }
  next();
};

export const authorize = (req, res, next) => {
  const path = req.originalUrl.split("?")[0]; //remove the parameters
  const matchedPrefix = Object.keys(ROUTE_ROLE_MAP).find(
    (prefix) => path === prefix || path.startsWith(prefix + "/"),
  );

  if (matchedPrefix) {
    if (req.tokenError) {
      const message =
        req.tokenError.name === "TokenExpiredError"
          ? "Session expired, please log in again"
          : "Invalid token";
      return res.status(401).json({ message });
    }

    if (!req.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const allowedRoles = ROUTE_ROLE_MAP[matchedPrefix];
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: "Access denied" });
    }
  }

  next();
};
