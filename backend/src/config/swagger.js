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
    description: "Authentication and catalogue API for VESTRA clothing brand",
  },
  servers: [
    {
      url: `http://localhost:${PORT}`,
      description: "Development server",
    },
  ],
  components: {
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
          Id: { type: "integer", example: 1 },
          Name: { type: "string", example: "John Doe" },
          Email: { type: "string", format: "email", example: "john@example.com" },
          Phone: { type: "string", nullable: true, example: "+92 300 1234567" },
          Address: { type: "string", nullable: true, example: "12 Mall Road" },
          City: { type: "string", nullable: true, example: "Lahore" },
          State: { type: "string", nullable: true, example: "Punjab" },
          "Postal Code": { type: "string", nullable: true, example: "54000" },
          GoogleId: {
            type: "string",
            nullable: true,
            description: "Set only by an OAuth sign-up; always null today — the Google button is presentational.",
            example: null,
          },
          details: {
            type: "object",
            nullable: true,
            description: "Free-form JSON column, unused so far",
            example: null,
          },
        },
      },

      SignupUser: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          name: { type: "string", example: "John Doe" },
          email: { type: "string", format: "email", example: "john@example.com" },
          phone: { type: "string", nullable: true, example: "+92 300 1234567" },
          address: { type: "string", nullable: true, example: "12 Mall Road" },
          city: { type: "string", nullable: true, example: "Lahore" },
          state: { type: "string", nullable: true, example: "Punjab" },
          postalCode: { type: "string", nullable: true, example: "54000" },
        },
      },
      ProductCard: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          name: { type: "string", example: "Ivory Chanderi 2-Piece Unstitched Suit" },
          description: { type: "string", nullable: true },
          category: { type: "string", example: "Unstitched Suits" },
          price: { type: "number", description: "In PKR", example: 8500 },
          image: {
            type: "string",
            nullable: true,
            description: "Primary image, root-relative; null if the product has none",
            example: "/clothes/2_piece_suits.jpeg",
          },
          colour: { type: "string", nullable: true, example: "Ivory" },
          size: { type: "string", nullable: true, example: "Unstitched" },
          stock: {
            type: "integer",
            description: "Units available, summed across the product's variants",
            example: 12,
          },
        },
      },
    },
    responses: {
      ValidationError: {
        description: "The request body failed validation",
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                status: { type: "string", example: "fail" },
                message: {
                  type: "string",
                  description: "Every failure joined into one readable sentence",
                  example: "Enter a valid email address. Password must be at least 8 characters",
                },
                errors: {
                  type: "array",
                  description: "The same failures, one entry per offending field",
                  items: {
                    type: "object",
                    properties: {
                      field: { type: "string", example: "email" },
                      message: { type: "string", example: "Enter a valid email address" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
};

const options = {
  swaggerDefinition,
  apis: ["./src/routes/*.js", "./src/controllers/*.js", "./src/server.js"],
};

const swaggerSpec = swaggerJSDoc(options);
export default swaggerSpec;
