# VESTRA

**VESTRA** is a clothing e-commerce experience. The repo is split into a React **frontend** (`frontend/`) and an Express **backend** (`backend/`) that serves a REST API — auth, catalogue and orders — backed by MySQL.

## Tech Stack

**Frontend**

| Area | Choice |
| --- | --- |
| Framework | [React 19](https://react.dev) |
| Build tool | [Vite 8](https://vite.dev) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com) (via `@tailwindcss/vite`) |
| Routing | [React Router 7](https://reactrouter.com) |
| HTTP | [axios](https://axios-http.com) (one configured instance with interceptors) |
| Linting | [oxlint](https://oxc.rs) |
| Fonts | Inter & Montserrat (Google Fonts) |

**Backend**

| Area | Choice |
| --- | --- |
| Runtime | [Node.js](https://nodejs.org) + [Express 4](https://expressjs.com) |
| Database | MySQL via [Sequelize 6](https://sequelize.org) ORM |
| Auth | [JWT](https://github.com/auth0/node-jsonwebtoken) bearer tokens; password hashing with [bcryptjs](https://github.com/dcodeIO/bcrypt.js) |
| Validation | [Joi](https://joi.dev) schemas behind a `validate` middleware |
| API docs | [Swagger UI](https://swagger.io) at `/api-docs` |

## Features

- **Immersive hero section** — full-screen autoplaying background video with layered gradient overlays and staggered, motion-reduced-friendly entrance animations.
- **Responsive navbar** — transparent on load, blurs and gains a border on scroll, with an animated hamburger menu for mobile and a live cart count.
- **Product catalogue** — a listing page and a detail page with size/colour variants, per-variant imagery and stock, and scroll position restored when you navigate back.
- **Cart** — variant-level lines (not product-level) persisted to `localStorage`, with quantities clamped to available stock. Viewable signed-out; login is only prompted at checkout.
- **Checkout & orders** — a delivery-details form that prefills from your last order, then order history, an order detail page, and cancellation that restores stock.
- **Toasts** — an app-wide toast system (`success`/`error`/`warning`/`info`) with optional actions, capped at three visible and announced via `aria-live`.
- **Authentication screens** — Login and Signup sharing a reusable `AuthLayout`, with a styled `TextField`. The "Continue with Google" button is intentionally disabled — there is no OAuth flow behind it yet.
- **Custom design system** — a dark, editorial palette (`ink`, `stone`, `mist`, `sand`, `cream`) defined as Tailwind theme tokens in `src/index.css`.
- **Accessibility-aware** — visible focus rings and `prefers-reduced-motion` support.

## Project Structure

```
frontend/
├── public/
│   ├── clothes/           # Product imagery + UI icons (cart, search, hamburger)
│   └── herosection2.mp4   # Hero background video
├── src/
│   ├── api/
│   │   ├── axios.js        # Configured instance + auth/error interceptors
│   │   ├── token.js        # Token read/write (localStorage)
│   │   ├── auth.js         # signup / login / me
│   │   ├── products.js     # getProducts / getProduct
│   │   └── orders.js       # placeOrder / fetchOrders / fetchOrder / cancelOrder
│   ├── components/
│   │   ├── shared/
│   │   │   └── TextField.jsx
│   │   ├── Navbar.jsx      # Fixed, scroll-aware navigation
│   │   ├── Home.jsx        # Landing page wrapper
│   │   ├── Hero.jsx        # Video hero section
│   │   ├── ProductList.jsx # Catalogue grid
│   │   ├── ProductCard.jsx
│   │   ├── ProductDetail.jsx
│   │   ├── Cart.jsx
│   │   ├── CartIcon.jsx
│   │   ├── Checkout.jsx
│   │   ├── Orders.jsx
│   │   ├── OrderDetail.jsx
│   │   ├── OrderStatus.jsx # Status pill
│   │   ├── Login.jsx
│   │   ├── Signup.jsx
│   │   └── GoogleButton.jsx
│   ├── context/
│   │   ├── AuthContext.jsx  # user, login(), logout()
│   │   ├── CartContext.jsx  # items, add/set/remove, count, subtotal
│   │   └── ToastContext.jsx # toast(), dismiss()
│   ├── layouts/
│   │   └── AuthLayout.jsx   # Shared auth page shell
│   ├── utils/
│   │   ├── format.js         # formatPrice / formatDate (fixed locale)
│   │   └── useScrollMemory.js
│   ├── config.js          # Env reads, storage keys, locale & currency
│   ├── App.jsx            # Routes
│   ├── main.jsx           # App entry point + provider nesting
│   └── index.css          # Tailwind import + theme tokens & animations
├── index.html
└── vite.config.js

backend/
└── src/
    ├── config/            # config.js (env), db.js, jwt.js, swagger.js
    ├── controllers/       # authController, productController, orderController
    ├── middleware/        # auth.js (requireAuth), validate.js (Joi)
    ├── models/            # Sequelize models; associations live in index.js
    ├── routes/            # router.js mounts auth / products / orders
    ├── schema/            # Joi schemas (auth, product, order, shared/fields)
    ├── scripts/           # setup-database.js, seed-products.js
    └── server.js          # CORS, JSON body parsing, DB check, listen
```

## Routes

| Path | Component | Description |
| --- | --- | --- |
| `/` | `Home` | Landing page with the video hero and catalogue |
| `/products/:id` | `ProductDetail` | Variant picker, imagery, add to cart |
| `/cart` | `Cart` | Cart contents — public |
| `/checkout` | `Checkout` | Delivery details and order placement — **login required** |
| `/orders` | `Orders` | Order history — **login required** |
| `/orders/:id` | `OrderDetail` | Single order, with cancel — **login required** |
| `/login` | `Login` | Sign-in form |
| `/signup` | `Signup` | Registration form |
| `*` | — | Not-found fallback |

There is no router-level guard component. Pages that need a session redirect inline with `<Navigate to="/login" replace />`, and `Checkout` passes `state: { from: '/cart' }` so you land back where you were. This is a UI convenience only — the backend independently enforces access on every protected endpoint.

Provider nesting (`main.jsx`): `BrowserRouter > ToastProvider > AuthProvider > CartProvider > App`.

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org) 18+ (developed on v22)
- npm 10+
- A running MySQL instance

Start the backend first — the frontend has no mock data and every page reads from the API.

### Installation

```bash
cd frontend
npm install
cp .env.example .env
```

### Development

Start the Vite dev server with hot module replacement:

```bash
npm run dev
```

The app runs at `http://localhost:5173` by default. `npm run lint` runs oxlint; there is no test suite yet.

### Environment Variables

See [`frontend/.env.example`](frontend/.env.example).

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:5000` | Backend base URL. Must match the backend's `PORT`. |
| `VITE_BRAND_NAME` | `VESTRA` | Brand name shown in the UI. |

Vite reads env files at startup only, so restart the dev server after editing `.env`.

Anything prefixed `VITE_` is bundled into the client and visible to anyone using the site — never put secrets there.

## Backend

An Express API providing authentication, the product catalogue and orders, with data persisted to MySQL through Sequelize models (`User`, `Products`, `ProductVariants`, `ProductImage`, `Orders`, `OrderItems`). Associations are declared only in [`src/models/index.js`](backend/src/models/index.js) — import from there, not from a model file directly, or eager loading won't work.

`server.js` wires CORS, JSON parsing and the database check; every path is owned by [`src/routes/router.js`](backend/src/routes/router.js), including the health check and the 404 catch-all.

### API Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/` | — | Health check |
| `POST` | `/api/auth/signup` | — | Register a new user |
| `POST` | `/api/auth/login` | — | Authenticate a user; returns a JWT |
| `GET` | `/api/auth/me` | Bearer | Return the signed-in user's record |
| `GET` | `/api/products` | — | Catalogue: primary image and stock summed across variants |
| `GET` | `/api/products/:id` | — | One product with all variants and ordered images |
| `GET` | `/api/orders` | Bearer | The caller's order history, newest first |
| `GET` | `/api/orders/last` | Bearer | Delivery details of the most recent order (`null` if none) |
| `POST` | `/api/orders` | Bearer | Place an order |
| `GET` | `/api/orders/:id` | Bearer | One order, scoped to the caller |
| `PATCH` | `/api/orders/:id/cancel` | Bearer | Cancel an order and restore stock |
| `GET` | `/api-docs` | — | Interactive Swagger documentation |

Orders are scoped to the token, not just filtered by it — requesting someone else's order returns `404`, never their data. Cancelling an order that is already `delivered`, `refunded` or `cancelled` returns `409`.

`POST /api/orders` does not trust the prices or totals the client sends: it re-reads each variant server-side, checks stock, and decrements it as part of placing the order.

### Authentication

`POST /api/auth/login` returns a signed JWT alongside the user record. Send it back on protected routes as a header:

```
Authorization: Bearer <token>
```

`requireAuth` ([`src/middleware/auth.js`](backend/src/middleware/auth.js)) verifies the signature and expiry, then sets `req.user` to `{ id, email }` from the token payload. Anything invalid, expired or missing gets a `401`. Guard a new route by slotting it in before the handler:

```js
router.get("/orders", requireAuth, listOrders);
```

The payload is a snapshot from login time and is signed, not encrypted — never put a secret in it, and re-read the database when a handler needs the current record.

Signing up does **not** return a token: creating an account is not signing in, and the frontend sends new users to `/login` afterwards.

On the client the token lives in `localStorage` under `vestra_token` and is attached per request by an axios interceptor. There is no refresh token and no silent renewal — when a token expires the next call fails and `AuthContext` clears the session on the following mount. Tokens are valid for 7 days.

### Validation

Request bodies and route params go through Joi schemas in [`src/schema/`](backend/src/schema/), applied by the `validate` middleware:

```js
router.post("/", validate(checkoutSchema), createOrder);
router.get("/:id", validate(orderIdSchema, "params"), getOrderById);
```

`validate` runs with `abortEarly: false` and `stripUnknown: true`, so a bad request comes back as a `400` listing *every* problem at once (`{ status, message, errors: [{ field, message }] }`), and the handler only ever sees fields the schema declared. It also replaces `req[property]` with the coerced value, so handlers get numbers where the schema said number. Shared field rules (email, id params) live in `src/schema/shared/fields.js`.

On protected routes `requireAuth` runs *before* `validate`, so a bad token gives `401` rather than leaking whether the body was well-formed.

### Setup

```bash
cd backend
npm install
```

Create your `.env` from the template and fill in your database password and `JWT_SECRET`, then create the schema and seed the catalogue:

```bash
cp .env.example .env
npm run db:setup   # creates the database and tables (idempotent)
npm run db:seed    # seeds products, variants and images (idempotent)
```

Then start the dev server (with `--watch` reload):

```bash
npm run dev   # or: npm start
```

Both database scripts are safe to re-run — `db:setup` is `IF NOT EXISTS` throughout, and `db:seed` reconciles against what is already there rather than duplicating it.

### Environment Variables

[`backend/.env.example`](backend/.env.example) is the source of truth — it documents every variable with its default. In short:

| Variable | Default | Description |
| --- | --- | --- |
| `JWT_SECRET` | **none** | **Required** — key used to sign login tokens. The server refuses to start without it. Generate with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. |
| `PORT` | `5000` | Port the API listens on. Must match the frontend's `VITE_API_URL`. |
| `CLIENT_ORIGIN` | `*` | Allowed CORS origin — the frontend's URL. Set this in any deployed environment. |
| `DB_HOST`, `DB_PORT` | `localhost`, `3306` | Where MySQL is running. |
| `DB_USER`, `DB_PASSWORD` | `root`, empty | MySQL credentials. |
| `DB_NAME` | `ecommerce` | Database name — `npm run db:setup` creates it. |
| `IMAGE_BASE_URL` | `/clothes` | Prefix the seed script writes into image paths. |

Token lifetime is **not** an env var — it is fixed at `7d` in `config.jwt.expiresIn` ([`src/config/config.js`](backend/src/config/config.js)).

`.env` is git-ignored; `.env.example` is committed. When you add a variable, add it to the template too.

A running MySQL instance is required — the server calls `sequelize.authenticate()` on boot and exits if it can't connect.

## Styling & Theming

Tailwind CSS 4 is configured through the Vite plugin — no separate `tailwind.config.js` is required. The design tokens live in [`src/index.css`](frontend/src/index.css) under the `@theme` block:

| Token | Value | Usage |
| --- | --- | --- |
| `ink` | `#0a0a0b` | Primary background |
| `stone` | `#17171a` | Elevated surfaces |
| `mist` | `#a0a0a8` | Muted text |
| `sand` | `#d6d3cb` | Accent / secondary text |
| `cream` | `#f5f3ee` | Primary text |

Use these as regular Tailwind utilities, e.g. `bg-ink`, `text-cream`, `border-sand/40`. Two fonts are exposed the same way: `font-sans` (Inter) and `font-display` (Montserrat).

Prices and dates are formatted through [`src/utils/format.js`](frontend/src/utils/format.js), which pins `en-PK` / `PKR` rather than following the visitor's locale — the store prices in one currency, so the formatting shouldn't drift per browser.
