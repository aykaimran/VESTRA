/**
 *
 * The `@swagger` blocks below are the source of truth for the OpenAPI spec —
 * swagger-jsdoc reads them at boot to build the /api-docs page, so update the
 * annotation alongside any change to a route's contract.
 */

import { Router } from "express";
import { signup, login, me } from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { signupSchema, loginSchema } from "../validation/schemas.js";

const router = Router();

/**
 * @swagger
 * /api/auth/signup:
 *   post:
 *     summary: Register a new user
 *     description: >
 *       Creates a new user account. Returns no token — registering is not
 *       signing in; call /api/auth/login afterwards to get one. Fields the
 *       schema does not declare are dropped rather than rejected.
 *     tags:
 *       - Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 255
 *                 example: John Doe
 *               email:
 *                 type: string
 *                 format: email
 *                 maxLength: 255
 *                 description: Lowercased and trimmed before it is stored
 *                 example: john@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 minLength: 8
 *                 maxLength: 72
 *                 example: securepassword123
 *               phone:
 *                 type: string
 *                 maxLength: 50
 *                 example: +92 300 1234567
 *               address:
 *                 type: string
 *                 maxLength: 255
 *                 example: 12 Mall Road
 *               city:
 *                 type: string
 *                 maxLength: 100
 *                 example: Lahore
 *               state:
 *                 type: string
 *                 maxLength: 100
 *                 example: Punjab
 *               postalCode:
 *                 type: string
 *                 maxLength: 20
 *                 example: "54000"
 *     responses:
 *       201:
 *         description: User created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Signup successful
 *                 user:
 *                   $ref: '#/components/schemas/SignupUser'
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       409:
 *         description: Email already registered
 *       500:
 *         description: Internal server error
 */
router.post("/signup", validate(signupSchema), signup);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login a user
 *     description: Authenticates a user with email and password
 *     tags:
 *       - Authentication
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: john@example.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: securepassword123
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Login successful
 *                 token:
 *                   type: string
 *                   description: >
 *                     Signed JWT — send it back as an `Authorization: Bearer <token>`
 *                     header to reach protected routes.
 *                   example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIn0.7pQx
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       400:
 *         $ref: '#/components/responses/ValidationError'
 *       401:
 *         description: >
 *           Invalid email or password. A wrong password and an unregistered
 *           email return the same message on purpose, so the response cannot be
 *           used to discover which emails have accounts.
 *       500:
 *         description: Internal server error
 */
router.post("/login", validate(loginSchema), login);

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get the signed-in user
 *     description: >
 *       Returns the account belonging to the supplied token. Requires an
 *       `Authorization: Bearer <token>` header — use the token from /api/auth/login,
 *       or click Authorize above to send it from these docs.
 *     tags:
 *       - Authentication
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: The authenticated user
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: >
 *           Token missing, invalid, or expired — or the account it names has
 *           since been deleted. The record is re-read on every call, so a token
 *           alone is not proof the user still exists.
 *       500:
 *         description: Internal server error
 */
router.get("/me", requireAuth, me);

export default router;