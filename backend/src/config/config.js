/**
 * The single source of truth for backend configuration: every setting is
 * defined once here and imported, rather than re-read from process.env at each
 * use. Loads dotenv itself, so importing it is enough to get a populated config.
 */

import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
const backendRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);

const jwtSecret = process.env.JWT_SECRET;

const config = {
  server: {
    port: Number(process.env.PORT) || 5000,
    clientOrigin: process.env.CLIENT_ORIGIN || "*",
    publicUrl: (
      process.env.PUBLIC_URL ||
      `http://localhost:${Number(process.env.PORT) || 5000}`
    ).replace(/\/$/, ""),
  },

  uploads: {
    dir: process.env.UPLOADS_DIR
      ? path.resolve(backendRoot, process.env.UPLOADS_DIR)
      : path.join(backendRoot, "uploads"),
    route: `${process.env.API_PREFIX || "/api"}/clothes`,
    profileRoute: `${process.env.API_PREFIX || "/api"}/profile`,

    maxFileSize: Number(process.env.UPLOAD_MAX_MB) || 50,
    allowedTypes: {
      "image/jpeg": ".jpeg",
      "image/png": ".png",
      "image/svg+xml": ".svg",
      "image/webp": ".webp",
    },
  },

  db: {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    name: process.env.DB_NAME || "ecommerce",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    dialect: "mysql",
    pool: {
      max: 10,
      min: 0,
      acquire: 30000, // ms to wait for a free connection before erroring
      idle: 10000, // ms a connection may sit unused before being released
    },
  },

  jwt: {
    expiresIn: "7d",
    secret: jwtSecret,
  },

  seed: {
    imageBaseUrl: `${process.env.API_PREFIX || "/api"}/clothes`,
  },

  api: {
    title: "VESTRA API",
    version: "1.0.0",
    description: "Authentication and catalogue API for VESTRA clothing brand",
    prefix: "/api",
  },

  pagination: {
    maxLimit: 20,
  },

  roles: {
    default: process.env.DEFAULT_ROLE || "customer",
    admin: "admin",
    customer: "customer",
  },

  orders: {
    statuses: [
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
      "refunded",
    ],
    cancellableStatuses: ["pending", "confirmed", "processing"],
    activeStatuses: ["pending", "confirmed", "processing", "shipped"],
    closedStatuses: ["cancelled", "refunded"],
  },

  stockLevels: {
    out: "out",
    low: "low",
    ok: "ok",
    lowThreshold: 5,
  },

  discounts: {
    types: ["coupon", "automatic"],
    valueTypes: ["fixed", "percentage"],
  },

  auth: {
    saltRounds: Number(process.env.SALT_ROUNDS) || 10,
    resetPassword: {
      expiryMinutes: 60,
      routePath: "/reset-password",
    },
  },

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    redirectUri: process.env.GOOGLE_REDIRECT_URI,
    authUri: "https://accounts.google.com/o/oauth2/auth",
    tokenUri: "https://oauth2.googleapis.com/token",
    userInfoUri: "https://www.googleapis.com/oauth2/v2/userinfo",
    certUri: "https://www.googleapis.com/oauth2/v1/certs",
    javascriptOrigins: ["http://localhost:5173"],

    scopes: ["openid", "email", "profile"],
  },

  gemini: {
    apiKey: process.env.GEMINI_API_KEY,
  },

  email: {
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || "",
    pass: process.env.SMTP_PASS || "",
    from: process.env.SMTP_FROM || "VESTRA <no-reply@vestra.com>",
  },
};

export default config;
