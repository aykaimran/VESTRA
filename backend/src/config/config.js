/**
 * Environment-based runtime configuration.
 * Business/enum constants live in src/constants/index.js.
 * Importing this file is enough to load .env (via dotenv/config).
 */

import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { API_PREFIX } from "../constants/index.js";

const backendRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);

const config = {
  server: {
    port: Number(process.env.PORT) || 5000,
    clientOrigin: process.env.CLIENT_ORIGIN || "*",
    publicUrl: (
      process.env.PUBLIC_URL ||
      `http://172.20.2.72:${Number(process.env.PORT) || 5000}`
    ).replace(/\/$/, ""),
  },

  uploads: {
    dir: process.env.UPLOADS_DIR
      ? path.resolve(backendRoot, process.env.UPLOADS_DIR)
      : path.join(backendRoot, "uploads"),
    route: `${API_PREFIX}/clothes`,
    profileRoute: `${API_PREFIX}/profile`,
    maxFileSize: Number(process.env.UPLOAD_MAX_MB) || 50,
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
      acquire: 30000,
      idle: 10000,
    },
  },

  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: "7d",
  },

  seed: {
    imageBaseUrl: `${API_PREFIX}/clothes`,
  },

  api: {
    title: "VESTRA API",
    version: "1.0.0",
    description: "Authentication and catalogue API for VESTRA clothing brand",
    prefix: API_PREFIX,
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
  milvus: {
    address: process.env.MILVUS_ADDRESS || "localhost:19530",
    database: process.env.MILVUS_DATABASE || "ecommerce",
    collectionName: process.env.MILVUS_COLLECTION || "products",
    embeddingModel: process.env.EMBEDDING_MODEL || "Xenova/all-MiniLM-L6-v2",
    embeddingDim: Number(process.env.EMBEDDING_DIM) || 384,
    batchSize: Number(process.env.MILVUS_BATCH_SIZE) || 50,
    embeddingBatchSize: Number(process.env.EMBEDDING_BATCH_SIZE) || 32,
    indexType: process.env.MILVUS_INDEX_TYPE || "IVF_FLAT",
    metricType: process.env.MILVUS_METRIC_TYPE || "COSINE",
    indexParams: {
      nlist: Number(process.env.MILVUS_NLIST) || 128,
    },
  },
};

export default config;
