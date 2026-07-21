/**
 * Builds the OpenAPI spec at boot: the metadata and shared schemas below, plus
 * every `@swagger` block swagger-jsdoc finds in the files listed in options.apis.
 * server.js serves the result at /api-docs.
 */

import swaggerJSDoc from "swagger-jsdoc";
import config from "./config.js";

const swaggerDefinition = {
  openapi: "3.0.0",
  info: config.api,
  servers: [
    {
      url: `http://localhost:${config.server.port}`,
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
          Email: {
            type: "string",
            format: "email",
            example: "john@example.com",
          },
          Phone: { type: "string", nullable: true, example: "+92 300 1234567" },
          Address: { type: "string", nullable: true, example: "12 Mall Road" },
          City: { type: "string", nullable: true, example: "Lahore" },
          State: { type: "string", nullable: true, example: "Punjab" },
          "Postal Code": { type: "string", nullable: true, example: "54000" },
          GoogleId: {
            type: "string",
            nullable: true,
            description:
              "Set only by an OAuth sign-up; always null today — the Google button is presentational.",
            example: null,
          },
          Role: {
            type: "string",
            enum: ["customer", "admin"],
            description:
              "Everyone who signs up is a customer; the signup endpoint cannot set this. Promote with the db:make-admin script.",
            example: "customer",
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
          email: {
            type: "string",
            format: "email",
            example: "john@example.com",
          },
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
          name: {
            type: "string",
            example: "Ivory Chanderi 2-Piece Unstitched Suit",
          },
          description: { type: "string", nullable: true },
          category: { type: "string", example: "Unstitched Suits" },
          price: { type: "number", description: "In PKR", example: 8500 },
          image: {
            type: "string",
            nullable: true,
            description:
              "Primary image, root-relative; null if the product has none",
            example: "/clothes/2_piece_suits.jpeg",
          },
          colour: { type: "string", nullable: true, example: "Ivory" },
          size: { type: "string", nullable: true, example: "Unstitched" },
          stock: {
            type: "integer",
            description:
              "Units available, summed across the product's variants",
            example: 12,
          },
        },
      },

      ProductVariant: {
        type: "object",
        description:
          "One buyable size/colour of a product, with its own stock and images",
        properties: {
          id: { type: "integer", example: 1 },
          size: {
            type: "string",
            nullable: true,
            description:
              "A garment size (S/M/L) or a unit of sale — 'Free Size', 'Per Metre', 'Unstitched'",
            example: "Unstitched",
          },
          colour: { type: "string", nullable: true, example: "Ivory" },
          stock: {
            type: "integer",
            description: "Units available in this variant",
            example: 12,
          },
          images: {
            type: "array",
            description:
              "Root-relative image paths, ordered — the first is the primary image. Empty if the variant has no photos.",
            items: { type: "string", example: "/clothes/2_piece_suits.jpeg" },
          },
        },
      },

      Order: {
        type: "object",
        description: "A placed order, as the checkout endpoint reports it back",
        properties: {
          id: { type: "integer", example: 1 },
          orderNo: {
            type: "string",
            description:
              "The customer-facing reference — show this, not the id",
            example: "ORD-M8K2P1QW-4F7B2C",
          },
          total: {
            type: "number",
            description:
              "In PKR, computed from the catalogue's prices — not from anything the client sent",
            example: 17000,
          },
          status: {
            type: "string",
            enum: [
              "pending",
              "confirmed",
              "processing",
              "shipped",
              "delivered",
              "cancelled",
              "refunded",
            ],
            description:
              "Always `confirmed` on creation: there is no payment step to wait on.",
            example: "confirmed",
          },
        },
      },

      OrderItem: {
        type: "object",
        description: "One line of a placed order",
        properties: {
          id: {
            type: "integer",
            description: "The OrderItems row's id",
            example: 1,
          },
          productId: {
            type: "integer",
            description:
              "Links back to the catalogue — the product may since have changed or sold out",
            example: 1,
          },
          name: {
            type: "string",
            example: "Ivory Chanderi 2-Piece Unstitched Suit",
          },
          size: { type: "string", nullable: true, example: "Unstitched" },
          colour: { type: "string", nullable: true, example: "Ivory" },
          image: {
            type: "string",
            nullable: true,
            description:
              "The variant's primary image; null if it has none, or if the variant has since been deleted",
            example: "/clothes/2_piece_suits.jpeg",
          },
          quantity: { type: "integer", example: 2 },
          price: {
            type: "number",
            description:
              "The unit price paid, in PKR — captured at purchase, so it does not follow later repricing",
            example: 8500,
          },
        },
      },

      OrderHistoryEntry: {
        type: "object",
        description:
          "A placed order with its items and delivery address, as the history endpoints report it",
        properties: {
          id: { type: "integer", example: 1 },
          orderNo: {
            type: "string",
            description:
              "The customer-facing reference — show this, not the id",
            example: "ORD-M8K2P1QW-4F7B2C",
          },
          total: { type: "number", description: "In PKR", example: 17000 },
          status: {
            type: "string",
            enum: [
              "pending",
              "confirmed",
              "processing",
              "shipped",
              "delivered",
              "cancelled",
              "refunded",
            ],
            example: "confirmed",
          },
          placedAt: {
            type: "string",
            format: "date-time",
            description: "When the order was created",
            example: "2026-07-17T09:24:11.000Z",
          },
          canCancel: {
            type: "boolean",
            description:
              "Whether /api/orders/{id}/cancel would accept this order today — true before it arrives, false once delivered, refunded or cancelled. Computed server-side so the button and the endpoint cannot disagree.",
            example: true,
          },
          name: {
            type: "string",
            description:
              "Who the parcel was addressed to. Empty on an order that stored no name.",
            example: "John Doe",
          },
          phone: {
            type: "string",
            description: "Empty if none was given",
            example: "+92 300 1234567",
          },
          address: { type: "string", example: "12 Mall Road" },
          city: { type: "string", example: "Lahore" },
          state: { type: "string", example: "Punjab" },
          postalCode: { type: "string", example: "54000" },
          items: {
            type: "array",
            items: { $ref: "#/components/schemas/OrderItem" },
          },
        },
      },

      LastOrderDetails: {
        type: "object",
        description:
          "Where a customer's most recent order was sent — what the checkout offers to fill its form with",
        properties: {
          orderNo: {
            type: "string",
            description:
              "The order these details came from, so the offer can name it",
            example: "ORD-M8K2P1QW-4F7B2C",
          },
          name: {
            type: "string",
            description:
              "Who the parcel was addressed to. Empty on an order that stored no name.",
            example: "John Doe",
          },
          phone: {
            type: "string",
            description: "Empty if none was given",
            example: "+92 300 1234567",
          },
          address: { type: "string", example: "12 Mall Road" },
          city: { type: "string", example: "Lahore" },
          state: { type: "string", example: "Punjab" },
          postalCode: { type: "string", example: "54000" },
        },
      },

      ProductDetail: {
        type: "object",
        description:
          "A product with its variants kept apart, for the detail page",
        properties: {
          id: { type: "integer", example: 1 },
          name: {
            type: "string",
            example: "Ivory Chanderi 2-Piece Unstitched Suit",
          },
          description: { type: "string", nullable: true },
          category: { type: "string", example: "Unstitched Suits" },
          price: { type: "number", description: "In PKR", example: 8500 },
          details: {
            type: "object",
            nullable: true,
            description:
              "Free-form JSON column — fabric, work, care, what's included. Keys vary by product.",
            example: {
              fabric: "Chanderi",
              work: "Tonal thread embroidery",
              includes: ["Shirt", "Dupatta"],
              care: "Dry clean only",
            },
          },
          variants: {
            type: "array",
            items: { $ref: "#/components/schemas/ProductVariant" },
          },
        },
      },

      AdminImage: {
        type: "object",
        description: "One stored photo of a variant",
        properties: {
          id: { type: "integer", example: 1 },
          variantId: { type: "integer", example: 1 },
          url: {
            type: "string",
            description: "Absolute and ready to put in an <img src>",
            example: "http://localhost:5000/clothes/2_piece_suits.jpeg",
          },
          displayOrder: {
            type: "integer",
            minimum: 0,
            maximum: 4,
            description:
              "Position among the variant's photos; 0 shows first. At most one image per position.",
            example: 0,
          },
        },
      },

      AdminVariant: {
        type: "object",
        description:
          "A variant as the stock screen sees it — the level stock is actually counted at",
        properties: {
          id: { type: "integer", example: 1 },
          productId: {
            type: "integer",
            description:
              "Present on the stock-update response so the client knows which row to refresh",
            example: 1,
          },
          size: { type: "string", nullable: true, example: "Unstitched" },
          colour: { type: "string", nullable: true, example: "Ivory" },
          stock: {
            type: "integer",
            description: "Units available in this variant",
            example: 12,
          },
          images: {
            type: "array",
            items: { $ref: "#/components/schemas/AdminImage" },
          },
        },
      },

      AdminProduct: {
        type: "object",
        description:
          "A product with its variants kept apart, for the stock screen",
        properties: {
          id: { type: "integer", example: 1 },
          name: {
            type: "string",
            example: "Ivory Chanderi 2-Piece Unstitched Suit",
          },
          category: { type: "string", example: "Unstitched Suits" },
          price: { type: "number", description: "In PKR", example: 8500 },
          stock: {
            type: "integer",
            description:
              "Summed across the variants below — a total to scan, not the number to edit",
            example: 12,
          },
          variants: {
            type: "array",
            items: { $ref: "#/components/schemas/AdminVariant" },
          },
        },
      },
    },
    responses: {
      AdminOnly: {
        description: "The token is valid but does not carry the admin role",
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                message: { type: "string", example: "Admin access required" },
              },
            },
          },
        },
      },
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
                  description:
                    "Every failure joined into one readable sentence",
                  example:
                    "Enter a valid email address. Password must be at least 8 characters",
                },
                errors: {
                  type: "array",
                  description:
                    "The same failures, one entry per offending field",
                  items: {
                    type: "object",
                    properties: {
                      field: { type: "string", example: "email" },
                      message: {
                        type: "string",
                        example: "Enter a valid email address",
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
  },
};

const options = {
  swaggerDefinition,
  apis: ["./src/routes/*.js", "./src/controllers/*.js", "./src/server.js"],
};

const swaggerSpec = swaggerJSDoc(options);
export default swaggerSpec;
