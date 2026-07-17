/**
 * Wires up middleware, mounts the auth and product routes and the Swagger UI, then verifies
 * the database connection before binding the HTTP port — if the database is
 * unreachable the process exits instead of serving requests that would fail.
 *
 * Start with `npm run dev` (watch mode) or `npm start` from the backend/ folder.
 * Settings live in config/config.js; the ones it takes from the environment are
 * listed in .env.example.
 */


import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/products.js";
import swaggerUI from "swagger-ui-express";
import swaggerSpec from "./config/swagger.js";
import config from "./config/config.js";
import { sequelize } from "./models/index.js";

const app = express();

app.use(cors({ origin: config.server.clientOrigin }));
app.use(express.json());

/**
 * Health check — confirms the service is up without touching the database.
 *
 * @swagger
 * /:
 *   get:
 *     summary: Health check
 *     description: >
 *       Confirms the process is up and serving. Does not touch the database, so
 *       a 200 here does not imply the database is reachable — though the server
 *       only binds the port once it has connected at least once.
 *     tags:
 *       - System
 *     responses:
 *       200:
 *         description: The service is up
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ok
 *                 service:
 *                   type: string
 *                   example: VESTRA auth backend
 */
app.get("/", (req, res) => {
  res.json({ status: "ok", service: "VESTRA auth backend" });
});

// Interactive API docs, generated from the @swagger blocks in routes/.
app.use("/api-docs", swaggerUI.serve, swaggerUI.setup(swaggerSpec));

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);

/** Catch-all for unmatched paths, so clients get JSON instead of Express' HTML. */
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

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
