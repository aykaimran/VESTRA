/**
 * The spec is assembled at boot: `swaggerDefinition` supplies the metadata and
 * shared schemas, and swagger-jsdoc merges in every `@swagger` JSDoc block it
 * finds in the files matched by `options.apis`. Endpoints are therefore
 * documented next to the code that implements them (see routes/auth.js) rather
 * than in a separate spec file. server.js serves the result at /api-docs.
 */

import swaggerJSDoc from "swagger-jsdoc";

const PORT = process.env.PORT || 5000;

const swaggerDefinition = {
  openapi: "3.0.0",
  info: {
    title: "VESTRA API",
    version: "1.0.0",
    description: "Authentication API for VESTRA clothing brand",
  },
  servers: [
    {
      url: `http://localhost:${PORT}`,
      description: "Development server",
    },
  ],
  components: {
    // Declaring the scheme here is what puts the Authorize button in the UI;
    // a route opts into it with `security: [{ bearerAuth: [] }]`.
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description: "Paste the token returned by /api/auth/login.",
      },
    },
    schemas: {
      User: {
        type: "object",
        properties: {
          name: { type: "string" },
          email: { type: "string" },
          password: { type: "string" },
        },
      },
    },
  },
};

const options = {
  swaggerDefinition,
  apis: ["./src/routes/*.js", "./src/controllers/*.js"],
};

const swaggerSpec = swaggerJSDoc(options);
export default swaggerSpec;
