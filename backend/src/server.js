/**
 * Express app entry point: middleware and startup.
 * Routing lives in routes/router.js — this file only wires it in.
 * Verifies the database connection before binding the HTTP port.
 */

import path from "node:path";

import express from "express";
import cors from "cors";
import router from "./routes/router.js";
import config from "./config/config.js";
import { sequelize } from "./models/index.js";

const app = express();

app.use(
  cors({
    origin: config.server.clientOrigin,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "QUERY"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  config.uploads.route,
  express.static(path.join(config.uploads.dir, "clothes"), {
    maxAge: "7d",
    setHeaders: (res) => {
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  }),
);

app.use(
  config.uploads.profileRoute,
  express.static(path.join(config.uploads.dir, "profile"), {
    maxAge: "7d",
    setHeaders: (res) => {
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  }),
);

app.use(router);

const PORT = config.server.port;

sequelize
  .authenticate()
  .then(() => {
    console.log("Database connected (Sequelize)");
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Unable to connect to the database:", err);
    process.exit(1);
  });
