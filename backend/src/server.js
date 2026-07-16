/**
 * @file Express application entry point.
 *
 * Wires up middleware, mounts the auth routes and the Swagger UI, then verifies
 * the database connection before binding the HTTP port — if the database is
 * unreachable the process exits instead of serving requests that would fail.
 *
 * Start with `npm run dev` (watch mode) or `npm start` from the backend/ folder.
 * Requires a populated .env; see .env.example for the variables and defaults.
 */

// Loads .env into process.env. Must run before any module that reads config at
// import time (config/db.js and config/swagger.js both do).
import "dotenv/config";
import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import swaggerUI from "swagger-ui-express";
import swaggerSpec from "./config/swagger.js";
import { sequelize } from "./models/index.js";

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || "*" }));
app.use(express.json());

/** Health check — confirms the service is up without touching the database. */
app.get("/", (req, res) => {
  res.json({ status: "ok", service: "VESTRA auth backend" });
});

// Interactive API docs, generated from the @swagger blocks in routes/.
app.use("/api-docs", swaggerUI.serve, swaggerUI.setup(swaggerSpec));

app.use("/api/auth", authRoutes);

/** Catch-all for unmatched paths, so clients get JSON instead of Express' HTML. */
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

const PORT = process.env.PORT || 5000;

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
