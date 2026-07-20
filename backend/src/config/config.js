/**
 * The single source of truth for backend configuration: every setting is
 * defined once here and imported, rather than re-read from process.env at each
 * use. Loads dotenv itself, so importing it is enough to get a populated config.
 */

import "dotenv/config";

// Read and check up front: a missing JWT_SECRET must fail at boot, not at the
// first login attempt.
const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
    throw new Error(
        "JWT_SECRET is not set. Add it to backend/.env. see .env.example for how to generate one."
    );
}

const config = {
    server: {
        port: Number(process.env.PORT) || 5000,
        clientOrigin: process.env.CLIENT_ORIGIN || "*",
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
        imageBaseUrl: (process.env.IMAGE_BASE_URL || "/clothes").replace(/\/$/, ""),
    },
    api: {
        title: "VESTRA API",
        version: "1.0.0",
        description: "Authentication and catalogue API for VESTRA clothing brand",
    },
};

export default config;
