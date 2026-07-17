/**
 * The single source of truth for backend configuration. Every setting is
 * defined once here and imported, rather than re-read from process.env at each
 * use — which is how db.js and scripts/setup-database.js drifted to different
 * DB_PASSWORD defaults, and server.js and swagger.js each ended up carrying
 * their own `|| 5000`.
 *
 * What lives here, and what stays in .env:
 *   - Application policy that is the same in every deployment — token lifetime,
 *     pool sizing, API metadata — is written here as a literal. It is not a
 *     secret and does not vary by machine, so putting it in .env only added a
 *     way for two deployments to disagree about it.
 *   - Values that genuinely differ per machine (ports, hosts, database names)
 *     are read from .env here, in one place, together with their defaults.
 *   - Secrets are never written here. This file is committed; .env is not. So
 *     JWT_SECRET and DB_PASSWORD are read from the environment, and this file
 *     records only where they come from — see the note on jwt.secret below.
 *
 * This module loads dotenv itself, so importing it anywhere is enough to get a
 * populated config; importers no longer have to remember to `import
 * "dotenv/config"` ahead of it.
 */

import "dotenv/config";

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
        get secret() {
            const secret = process.env.JWT_SECRET;

            if (!secret) {
                throw new Error(
                    "JWT_SECRET is not set. Add it to backend/.env. see .env.example for how to generate one."
                );
            }

            return secret;
        },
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
