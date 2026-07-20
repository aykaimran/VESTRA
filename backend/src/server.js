/**
 * Express app entry point: middleware and startup.
 * Routing lives in routes/router.js — this file only wires it in.
 * Verifies the database connection before binding the HTTP port.
 */


import express from "express";
import cors from "cors";
import router from "./routes/router.js";
import config from "./config/config.js";
import { sequelize } from "./models/index.js";

const app = express();

app.use(cors({ origin: config.server.clientOrigin }));
app.use(express.json());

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
